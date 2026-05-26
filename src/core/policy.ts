import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface PolicyDoc {
  api: string;
  naming: {
    enforceNounSuffix: string;
    enforceCamelCase: boolean;
  };
  mutations: {
    alwaysIncludeUserErrors: boolean;
    alwaysIncludeIdOnCreate: boolean;
  };
  connections: {
    maxPageLimit: number;
    enforcePageInfo: boolean;
  };
  defaults: {
    enforceVariables: boolean;
  };
}

let policy: PolicyDoc;

try {
  const __dirname = resolve(fileURLToPath(import.meta.url), "..");
  const policyFilePath = resolve(__dirname, "../../src/policies/shopify_admin_policy.json");
  const rawData = readFileSync(policyFilePath, "utf8");
  policy = JSON.parse(rawData) as PolicyDoc;
} catch (e) {
  // Graceful fallback defaults in case of file reading issues
  policy = {
    api: "admin",
    naming: {
      enforceNounSuffix: "GraphqlDsl",
      enforceCamelCase: true
    },
    mutations: {
      alwaysIncludeUserErrors: true,
      alwaysIncludeIdOnCreate: true
    },
    connections: {
      maxPageLimit: 250,
      enforcePageInfo: true
    },
    defaults: {
      enforceVariables: true
    }
  };
}

export function getPolicy(): PolicyDoc {
  return policy;
}

export function defaults() {
  return policy.defaults;
}
