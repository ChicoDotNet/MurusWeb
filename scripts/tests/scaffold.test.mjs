import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
test('project targets .NET 10 and inherits enforced XML documentation',async()=>{
  const project=await readFile(new URL('../../src/Murus.Api/Murus.Api.csproj',import.meta.url),'utf8');
  const props=await readFile(new URL('../../Directory.Build.props',import.meta.url),'utf8');
  assert.match(project,/<TargetFramework>net10\.0<\/TargetFramework>/);
  assert.match(props,/<GenerateDocumentationFile>true<\/GenerateDocumentationFile>/);
  assert.match(props,/<WarningsAsErrors>[^<]*CS1591/);
});
