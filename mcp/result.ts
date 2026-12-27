import { ErrorCode, McpError, type CallToolResult, type ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import { MAX_TOOL_RESULT_BYTES, sizeInBytes } from "./validation.ts";

function serializeToolResult(payload: {ok:boolean}): CallToolResult {
  return {
    content:[{type:"text",text:JSON.stringify(payload)}],
    structuredContent:payload as Record<string,unknown>,
    isError:!payload.ok,
  };
}

/** Bound the actual serialized MCP result object, not its raw data or an
 * estimate. The text representation is JSON encoded again by the transport,
 * so quote/backslash/control escapes can make it larger than twice the data.
 */
export function formatToolResult(payload: {ok:boolean}): CallToolResult {
  const result=serializeToolResult(payload);
  if (sizeInBytes(JSON.stringify(result))<=MAX_TOOL_RESULT_BYTES) return result;
  const limited={ok:false,error:{code:"LIMIT",message:"Result exceeds output size limit; narrow the input."}};
  return serializeToolResult(limited);
}

export function formatCatalogResult(uri:string,data:unknown): ReadResourceResult {
  const result:ReadResourceResult={contents:[{uri,mimeType:"application/json",text:JSON.stringify(data)}]};
  if (sizeInBytes(JSON.stringify(result))>MAX_TOOL_RESULT_BYTES) {
    throw new McpError(ErrorCode.InvalidRequest,"Resource exceeds output limit. Use search_catalog and individual resources.");
  }
  return result;
}
