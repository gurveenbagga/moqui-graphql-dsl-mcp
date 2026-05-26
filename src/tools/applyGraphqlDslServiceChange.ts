import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  type ApplyGraphqlDslServiceChangeOutput,
  applyGraphqlDslServiceChangeInputSchema
} from "../schemas/applyGraphqlDslServiceChange.js";
import { resolveTargetRepoPath, isWithinRepo } from "../core/paths.js";

function extractServiceNameFromXml(serviceXml: string): string | undefined {
  const match = serviceXml.match(/<service\s+verb="([^"]+)"\s+noun="([^"]+)"/);
  if (!match) return undefined;
  return `${match[1]}#${match[2]}`;
}

function extractServiceBlockRange(fileText: string, verb: string, noun: string): [number, number] | null {
  const startMarker = `<service verb="${verb}" noun="${noun}">`;
  const startIdx = fileText.indexOf(startMarker);
  if (startIdx === -1) return null;
  const endMarker = "</service>";
  const endIdx = fileText.indexOf(endMarker, startIdx);
  if (endIdx === -1) return null;
  return [startIdx, endIdx + endMarker.length];
}

const TEST_GENERATION_NEXT_STEPS = [
  {
    step: 1,
    server: "moqui-graphql-dsl-mcp",
    tool: "generate_graphql_dsl_test_code",
    description: "Generate a Spock test case for the service that was just written to disk."
  },
  {
    step: 2,
    server: "moqui-graphql-dsl-mcp",
    tool: "apply_graphql_dsl_test_change",
    description: "Inject the generated Spock test into the target test file in the Moqui component."
  }
];

export async function applyGraphqlDslServiceChange(raw: unknown): Promise<ApplyGraphqlDslServiceChangeOutput> {
  const parsed = applyGraphqlDslServiceChangeInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      changedFiles: [],
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }

  const input = parsed.data;
  const validationWarnings: string[] = [];

  // Soft gate: flag if Shopify schema validation was not explicitly confirmed.
  // We do not block the write — external AI clients may have run validation
  // via shopify-dev-mcp without knowing to pass shopifyValidated: true.
  // The mandatoryNextSteps in plan/generate tools handle proactive education.
  if (!input.shopifyValidated) {
    validationWarnings.push(
      "SHOPIFY_VALIDATION_NOT_CONFIRMED: This service was written without explicit Shopify schema " +
      "validation confirmation. Ensure validate_graphql_codeblocks (shopify-dev-mcp) has been run " +
      "on the generated query before deploying. Pass shopifyValidated: true to suppress this warning."
    );
  }

  const repoPath = resolveTargetRepoPath(input.targetRepoPath);
  const absolutePath = resolve(repoPath, input.targetFilePath);
  if (!isWithinRepo(repoPath, absolutePath)) {
    return { status: "error", changedFiles: [], errors: [`targetFilePath resolves outside target repo: ${absolutePath}`] };
  }
  const original = await readFile(absolutePath, "utf8");
  const derivedServiceName = input.serviceName ?? extractServiceNameFromXml(input.serviceXml);
  const [verb, noun] = derivedServiceName?.split("#") ?? [];

  if ((input.insertMode === "update_service" || input.insertMode === "auto") && verb && noun) {
    const blockRange = extractServiceBlockRange(original, verb, noun);
    if (blockRange) {
      const [start, end] = blockRange;
      const updated = `${original.slice(0, start)}${input.serviceXml}${original.slice(end)}`;
      await writeFile(absolutePath, updated, "utf8");
      return {
        status: "ok",
        changedFiles: [{ path: absolutePath, changeType: "updated", serviceName: derivedServiceName }],
        diffSummary: `Updated existing service ${derivedServiceName} in ${input.targetFilePath}`,
        mandatoryNextSteps: TEST_GENERATION_NEXT_STEPS,
        validationWarnings,
        errors: []
      };
    }
    if (input.insertMode === "update_service") {
      return {
        status: "error",
        changedFiles: [],
        errors: [`Service ${derivedServiceName} not found for update in ${input.targetFilePath}`]
      };
    }
  }

  const marker = "</services>";
  const markerIdx = original.lastIndexOf(marker);
  if (markerIdx === -1) {
    return { status: "error", changedFiles: [], errors: ["Invalid service XML: missing </services>"] };
  }

  const insertion = `\n\n    ${input.serviceXml}\n`;
  const updated = original.slice(0, markerIdx) + insertion + original.slice(markerIdx);
  await writeFile(absolutePath, updated, "utf8");

  return {
    status: "ok",
    changedFiles: [{ path: absolutePath, changeType: "updated", serviceName: derivedServiceName }],
    diffSummary: `Inserted service block into ${input.targetFilePath}`,
    mandatoryNextSteps: TEST_GENERATION_NEXT_STEPS,
    validationWarnings,
    errors: []
  };
}
