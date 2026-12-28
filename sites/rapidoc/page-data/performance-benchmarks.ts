import * as yaml from "js-yaml";
import { readDataYaml } from "../utils/readDataYaml";

export interface BenchmarkSpecItem {
  id: string;
  name: string;
  subtitle: string;
  format: string;
  fileSize: string;
  operations: number | string;
  focusedModeTime: string;
  tagModeTime?: string;
  /** The spec has no tags: tag mode was measured with tags made from its paths (`generate-missing-tags`) */
  tagsGenerated?: boolean;
  viewModeTime: string;
  readModeTime: string;
  domNodesFocused: string;
  scrollStability: string;
  badge?: string;
}

export interface PerformanceBenchmarksData {
  benchmarks: BenchmarkSpecItem[];
}

const benchmarkData = yaml.load(
  readDataYaml("performance-benchmarks.yaml"),
) as PerformanceBenchmarksData;

export { benchmarkData };
