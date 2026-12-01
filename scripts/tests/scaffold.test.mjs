import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
test('project targets .NET 10 and enforces XML documentation',async()=>{
  const xml=await readFile(new URL('../../src/Murus.Api/Murus.Api.csproj',import.meta.url),'utf8');
  assert.match(xml,/<TargetFramework>net10\.0<\/TargetFramework>/);
  assert.match(xml,/<GenerateDocumentationFile>true/);
  assert.match(xml,/CS1591/);
});
