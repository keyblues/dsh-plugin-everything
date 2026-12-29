import { acquireBridge } from './lib/bridge.js';
import Schema from './vendor/schemastery/index.mjs';
import { configuration, MAX_RESULTS, SORT_NAMES } from './lib/search.js';
import { createService } from './lib/service.js';
import { renderSearch, renderStatus, searchCardMeta, statusCardMeta } from './lib/presentation.js';

export const inject = ['tools'];
export const name = 'everything';
export const Config = Schema.object({
  autoStart: Schema.boolean().default(false).volatile()
});

function buildSearchTool(config, service) {
  return {
    name: 'everything_search',
    description:
      'Search filenames and folders across local Everything indexes. Spaces = AND, | = OR, ! excludes, quotes group spaces, * ? are wildcards. Filters include ext:, file:, folder:, path:, size:, dm:, regex:.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          description: 'Everything query, e.g. "report 2024 ext:pdf" or "folder:node_modules".'
        },
        max: {
          type: 'integer',
          description: `Maximum results, 1-${MAX_RESULTS}; defaults to the plugin config (${config.maxResults}).`
        },
        offset: { type: 'integer', description: 'Skip this many matches. Use nextOffset to continue with the same query and sort.' },
        sort: {
          type: 'string',
          enum: SORT_NAMES,
          description: 'Default name. recent = recently changed.'
        },
        descending: {
          type: 'boolean',
          description: 'Reverse the sort order.'
        }
      },
      required: ['query']
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string' },
          total: { type: 'integer' },
          offset: { type: 'integer' },
          nextOffset: { type: 'integer' },
          actualSort: { type: 'string' },
          actualDescending: { type: 'boolean' },
          returned: { type: 'integer' },
          truncated: { type: 'boolean' },
          results: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                path: { type: 'string' },
                name: { type: 'string' },
                folder: { type: 'boolean' },
                size: { type: 'integer' },
                modified: { type: 'string' }
              },
              required: ['path', 'name', 'folder']
            }
          }
        },
        required: ['query', 'total', 'returned', 'truncated', 'results']
      },
      render: renderSearch,
      presentationMeta: searchCardMeta
    },
    presentCall(args) {
      const input = args !== null && typeof args === 'object' && !Array.isArray(args) ? args : {};
      const requested = input.query;
      return {
        card: 'generic',
        title: `Search files: ${typeof requested === 'string' && requested !== '' ? requested : '(all items)'}`,
        kind: 'search',
        rawInput: { ...input }
      };
    },
    execute: service.search
  };
}

function buildStatusTool(service) {
  return {
    name: 'everything_status',
    description:
      'Check the local voidtools Everything client: availability, version, indexed item count, SDK DLL path. ' +
      'Use when a search fails or the user asks whether Everything is ready.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {}
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          available: { type: 'boolean' },
          autoStart: { type: 'boolean' },
          platform: { type: 'string' },
          sdkDll: { type: 'string' },
          clientVersion: { type: 'string' },
          databaseLoaded: { type: 'boolean' },
          indexedItems: { type: 'integer' },
          errorCode: { type: 'string' },
          error: { type: 'string' },
          hint: { type: 'string' }
        },
        required: ['available', 'platform', 'sdkDll']
      },
      render: renderStatus,
      presentationMeta: statusCardMeta
    },
    presentCall() {
      return { card: 'generic', title: 'Check Everything status', kind: 'other' };
    },
    execute: service.status
  };
}

export function apply(ctx, rawConfig) {
  const config = configuration(rawConfig);
  const { bridge, release } = acquireBridge(config.sdkPath);
  const service = createService(config, bridge);
  ctx.effect(() => () => {
    service.dispose();
    release();
  }, 'everything sdk bridge');
  for (const tool of [buildSearchTool(config, service), buildStatusTool(service)]) {
    ctx.effect(() => ctx.tools.register(tool), tool.name);
  }
}
