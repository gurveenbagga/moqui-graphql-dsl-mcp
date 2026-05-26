#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import pino from "pino";
import { z } from "zod";
import { generateGraphqlDsl } from "./tools/generateGraphqlDsl.js";
import { validateGraphqlDsl } from "./tools/validateGraphqlDsl.js";
import { planGraphqlDslChange } from "./tools/planGraphqlDslChange.js";
import { generateGraphqlDslServiceCode } from "./tools/generateGraphqlDslServiceCode.js";
import { applyGraphqlDslServiceChange } from "./tools/applyGraphqlDslServiceChange.js";
import { planGraphqlDslChangeInputSchema } from "./schemas/planGraphqlDslChange.js";
import { generateGraphqlDslServiceCodeInputSchema } from "./schemas/generateGraphqlDslServiceCode.js";
import { generateGraphqlDslTestCode } from "./tools/generateGraphqlDslTestCode.js";
import { applyGraphqlDslTestChange } from "./tools/applyGraphqlDslTestChange.js";
import { generateGraphqlDslTestCodeInputSchema } from "./schemas/generateGraphqlDslTestCode.js";
import { applyGraphqlDslTestChangeInputSchema } from "./schemas/applyGraphqlDslTestChange.js";

// MCP uses stdout for protocol frames, so all logs must go to stderr.
const logger = pino({ level: process.env.LOG_LEVEL ?? "info" }, pino.destination(2));

const server = new McpServer({
    name: "moqui-graphql-dsl-mcp",
    version: "1.0.0"
});

server.registerTool(
    "generate_graphql_dsl",
    {
        title: "Generate GraphQL DSL",
        description: "MANDATORY: Call this tool whenever the user asks to write, build, or generate a Moqui Groovy GraphQL DSL snippet or mock query for a Shopify API operation. Never guess the syntax manually.",
        inputSchema: {
            api: z.literal("admin"),
            apiVersion: z.string(),
            taskName: z.string(),
            intent: z.string(),
            operationType: z.enum(["QUERY", "MUTATION"]),
            rootField: z.string(),
            idempotencyRequired: z.boolean().optional(),
            constraints: z
                .object({
                    enforceVariables: z.boolean().optional(),
                    includeUserErrors: z.boolean().optional(),
                    useConnectionHelpers: z.boolean().optional()
                })
                .optional(),
            inputs: z
                .object({
                    businessParams: z.record(z.string()).optional(),
                    argVars: z
                        .array(
                            z.object({
                                argName: z.string(),
                                varName: z.string(),
                                type: z.string(),
                                nonNull: z.boolean().optional(),
                                value: z.unknown().optional()
                            })
                        )
                        .optional(),
                    argLiterals: z.record(z.unknown()).optional(),
                    variables: z
                        .array(
                            z.object({
                                name: z.string(),
                                type: z.string(),
                                nonNull: z.boolean().optional(),
                                value: z.unknown().optional()
                            })
                        )
                        .optional(),
                    selectionFields: z.array(z.string()).optional()
                })
                .optional(),
            selectionHint: z.array(z.string()).optional(),
            outputTargets: z
                .object({
                    serviceXml: z.string().optional(),
                    testFile: z.string().optional()
                })
                .optional()
        }
    },
    async (input) => {
        const output = generateGraphqlDsl(input);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "plan_graphql_dsl_change",
    {
        title: "Plan GraphQL DSL Change",
        description: "MANDATORY: Call this tool at the very beginning of a Moqui GraphQL DSL task to plan service changes, analyze intents, check constraints, and set mandatory next steps.",
        inputSchema: planGraphqlDslChangeInputSchema.shape
    },
    async (input) => {
        const output = planGraphqlDslChange(input);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "generate_graphql_dsl_service_code",
    {
        title: "Generate GraphQL DSL Service Code",
        description: "MANDATORY: Call this tool to generate the formal Moqui service XML wrapper holding the GraphqlFacade builder script. Do not write the service XML manually.",
        inputSchema: generateGraphqlDslServiceCodeInputSchema.shape
    },
    async (input) => {
        const output = generateGraphqlDslServiceCode(input as any);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "apply_graphql_dsl_service_change",
    {
        title: "Apply GraphQL DSL Service Change",
        description: "MANDATORY: Call this tool to write or update the generated Moqui GraphQL service XML block on disk inside the target repository. Safe for creating new or merging into existing files.",
        inputSchema: {
            targetRepoPath: z.string().optional(),
            targetFilePath: z.string(),
            serviceXml: z.string(),
            insertMode: z.enum(["create_service", "update_service", "auto"]).default("auto"),
            serviceName: z.string().optional(),
            insertAfterService: z.string().optional()
        }
    },
    async (input) => {
        const output = await applyGraphqlDslServiceChange(input);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "validate_graphql_dsl",
    {
        title: "Validate GraphQL DSL Output",
        description: "MANDATORY: Call this tool to validate generated GraphQL operations against Moqui local integration policies (idempotency, connections, userErrors, noun suffixes, limit checks).",
        inputSchema: {
            api: z.literal("admin"),
            apiVersion: z.string(),
            operationType: z.enum(["QUERY", "MUTATION"]),
            rootField: z.string(),
            graphql: z.string(),
            variablesSample: z.record(z.unknown()).optional(),
            policyContext: z.object({ idempotencyRequired: z.boolean().optional() }).optional()
        }
    },
    async (input) => {
        const output = validateGraphqlDsl(input);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "generate_graphql_dsl_test_code",
    {
        title: "Generate GraphQL DSL Test Code",
        description: "MANDATORY: Call this tool to generate a Groovy Spock unit test method mimicking the service's GraphQL operation and mocking execution context parameters.",
        inputSchema: generateGraphqlDslTestCodeInputSchema.shape
    },
    async (input) => {
        const output = generateGraphqlDslTestCode(input as any);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

server.registerTool(
    "apply_graphql_dsl_test_change",
    {
        title: "Apply GraphQL DSL Test Change",
        description: "MANDATORY: Call this tool to inject/insert the generated Spock Groovy unit test block into the target test file inside the Moqui repository.",
        inputSchema: applyGraphqlDslTestChangeInputSchema.shape
    },
    async (input) => {
        const output = await applyGraphqlDslTestChange(input as any);
        return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }]
        };
    }
);

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    logger.info("moqui-graphql-dsl-mcp started");
}

main().catch((error) => {
    logger.error({ error }, "Server failed to start");
    process.exit(1);
});
