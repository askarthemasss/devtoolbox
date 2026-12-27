import test from "node:test";
import assert from "node:assert/strict";
import { formatCatalogResult, formatToolResult } from "./result.ts";
import { MAX_TOOL_RESULT_BYTES, sizeInBytes } from "./validation.ts";

test("wire result accounts for duplicate JSON and escape expansion even when twice the raw payload fits",()=>{
  const sample={ok:true,data:{text:"\\".repeat(75000)}};
  assert.ok(2*sizeInBytes(JSON.stringify(sample))<MAX_TOOL_RESULT_BYTES);
  const result=formatToolResult(sample);
  assert.equal(result.isError,true);
  assert.deepEqual(result.structuredContent,{ok:false,error:{code:"LIMIT",message:"Result exceeds output size limit; narrow the input."}});
  assert.ok(sizeInBytes(JSON.stringify(result))<=MAX_TOOL_RESULT_BYTES);
  const text=result.content[0];
  assert.ok(text.type==="text");
  assert.deepEqual(JSON.parse(text.text),result.structuredContent);
});

test("tool result accepts a fitting payload without truncating fields or Unicode",()=>{
  const payload={ok:true,data:{text:"🧪\"\\".repeat(6000),extra:"retained"}};
  const result=formatToolResult(payload);
  assert.equal(result.isError,false);
  assert.deepEqual(result.structuredContent,payload);
  const text=result.content[0];
  assert.ok(text.type==="text");assert.deepEqual(JSON.parse(text.text),payload);
  assert.ok(sizeInBytes(JSON.stringify(result))<=MAX_TOOL_RESULT_BYTES);
});

test("catalog read bounds the serialized JSON text in the result object",()=>{
  const uri="aitoolbox://catalog/tools/example";
  const payload={text:"\\".repeat(120000)};
  assert.ok(sizeInBytes(JSON.stringify(payload))<MAX_TOOL_RESULT_BYTES);
  assert.throws(()=>formatCatalogResult(uri,payload),/Resource exceeds output limit/);
  const small={text:"🧪\"\\".repeat(10)};
  const result=formatCatalogResult(uri,small),value=result.contents[0];
  assert.ok("text" in value);assert.equal(value.uri,uri);assert.deepEqual(JSON.parse(value.text),small);
  assert.ok(sizeInBytes(JSON.stringify(result))<=MAX_TOOL_RESULT_BYTES);
});
