import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config: Config = {
  coverageProvider: "v8",
  projects: [
    {
      displayName: "unit",
      testMatch: ["<rootDir>/src/lib/__tests__/**/*.test.ts"],
      testEnvironment: "node",
      moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
      transform: { "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: { jsx: "react-jsx" } }] },
    },
    {
      displayName: "integration",
      testMatch: ["<rootDir>/src/app/api/**/__tests__/**/*.test.ts"],
      testEnvironment: "node",
      moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
      transform: { "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: { jsx: "react-jsx" } }] },
      setupFiles: ["<rootDir>/jest.integration.setupFiles.ts"],
      setupFilesAfterEnv: ["<rootDir>/jest.integration.setup.ts"],
    },
    {
      displayName: "components",
      testMatch: ["<rootDir>/src/app/**/__tests__/**/*.test.tsx"],
      testEnvironment: "jsdom",
      moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
      transform: { "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: { jsx: "react-jsx" } }] },
      setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    },
  ],
};

export default createJestConfig(config);
