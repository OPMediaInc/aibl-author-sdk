import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  createAiblClient,
  uploadMedia,
  type AiblClient,
  type IamMeOutput,
  type PostListBySiteOutput,
} from './index';
import { formatSchemaType } from './mcp/api/ApiRegistryService';

describe('AIBL Author SDK Client Factory', () => {
  it('initializes client with custom baseUrl and token getter', () => {
    let tokenProvided = '';

    const client: AiblClient = createAiblClient({
      baseUrl: 'https://author.example.com',
      getAccessToken: async () => {
        tokenProvided = 'mock-jwt-token';
        return tokenProvided;
      },
    });

    assert.ok(client, 'Client should be instantiated');
    assert.ok(client.iam, 'Client should have iam router');
    assert.ok(client.iam.me, 'Client should have iam.me procedure');
    assert.ok(client.post, 'Client should have post router');
    assert.ok(client.organizations, 'Client should have organizations router');
  });

  it('normalizes base url ending with /api/trpc cleanly', () => {
    const client = createAiblClient({
      baseUrl: 'http://localhost:3000/api/trpc/',
    });

    assert.ok(client, 'Client should instantiate cleanly');
  });
});

describe('formatSchemaType', () => {
  it('formats primitive, nullable anyOf/oneOf, enum, array, and object schemas', () => {
    assert.strictEqual(formatSchemaType(undefined), 'any');
    assert.strictEqual(formatSchemaType({ type: 'string' }), 'string');
    assert.strictEqual(
      formatSchemaType({ anyOf: [{ type: 'string' }, { type: 'null' }] }),
      'string | null',
    );
    assert.strictEqual(
      formatSchemaType({ oneOf: [{ type: 'number' }, { type: 'null' }] }),
      'number | null',
    );
    assert.strictEqual(
      formatSchemaType({ type: 'string', enum: ['ORGANIZATION', 'SITE', 'POST'] }),
      'enum (ORGANIZATION | SITE | POST)',
    );
    assert.strictEqual(
      formatSchemaType({ type: 'array', items: { type: 'string' } }),
      'array<string>',
    );
    assert.strictEqual(
      formatSchemaType({ type: 'object', properties: { id: { type: 'string' } } }),
      'object',
    );
  });
});

describe('uploadMedia helper', () => {
  it('posts multipart FormData to /api/media/upload with Bearer token and strips /api/trpc', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({ id: 'asset-123', filename: 'photo.png' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const result = await uploadMedia({
      baseUrl: 'https://author.example.com/api/trpc/',
      getAccessToken: async () => 'test-token',
      file: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      filename: 'photo.png',
      orgSlugOrId: 'my-org',
      coreSlugOrId: 'my-core',
      scope: 'SITE',
      altText: 'A photo',
      submitForReview: false,
      fetch: mockFetch,
    });

    assert.strictEqual(result.id, 'asset-123');
    assert.strictEqual(capturedUrl, 'https://author.example.com/api/media/upload');
    assert.strictEqual(capturedInit?.method, 'POST');
    assert.strictEqual((capturedInit?.headers as Record<string, string>)['Authorization'], 'Bearer test-token');

    const body = capturedInit?.body as FormData;
    assert.ok(body instanceof FormData, 'Body should be FormData');
    assert.strictEqual(body.get('orgSlugOrId'), 'my-org');
    assert.strictEqual(body.get('coreSlugOrId'), 'my-core');
    assert.strictEqual(body.get('scope'), 'SITE');
    assert.strictEqual(body.get('filename'), 'photo.png');
    assert.strictEqual(body.get('altText'), 'A photo');
    assert.strictEqual(body.get('submitForReview'), 'false');
    const uploadedFile = body.get('file') as File;
    assert.ok(uploadedFile, 'FormData should contain file');
    assert.strictEqual(uploadedFile.name, 'photo.png');
  });

  it('throws descriptive error message on non-2xx JSON response', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });

    await assert.rejects(
      () =>
        uploadMedia({
          baseUrl: 'https://author.example.com',
          file: Buffer.from('hello'),
          filename: 'hello.txt',
          orgSlugOrId: 'my-org',
          fetch: mockFetch,
        }),
      /Unauthorized/,
    );
  });
});
