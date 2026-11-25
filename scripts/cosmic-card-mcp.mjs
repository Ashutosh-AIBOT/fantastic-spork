#!/usr/bin/env node
/**
 * Universal Cosmic Card MCP Server
 * Standard Model Context Protocol (JSON-RPC 2.0 stdio) server connecting OpenClaw,
 * Hermes, Claude Code, and Cursor to Cosmic Browser's live Profile and Project Cards.
 */

import { readFileSync } from 'node:fs'
import http from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import readline from 'node:readline'

const PORT = 47321
const SERVER_NAME = 'cosmic-card'
const SERVER_VERSION = '1.0.0'
const args = process.argv.slice(2)
const flagVal = (flag) => { const idx = args.indexOf(flag); return idx >= 0 ? args[idx + 1] : undefined }
const positional = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'))
const TARGET_PERSON_ID = positional || process.env.COSMIC_PERSON_ID || 'vp-person-ashutosh'
const ACCESS_SCOPE = {
  level: flagVal('--level') || process.env.COSMIC_LEVEL || 'L11',
  scope: flagVal('--scope') || process.env.COSMIC_SCOPE || 'profile',
  entityId: flagVal('--id') || process.env.COSMIC_ENTITY_ID || TARGET_PERSON_ID
}

const TOOLS = [
  {
    name: 'get_project_card',
    description: 'Read complete Profile and Project Card data: Life Goal, 5 Stages to Top 1, Identity/Bio, 8 Ways to Earn, streak, targets, and tries.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'update_profile_stage',
    description: 'Update the target description or completion status of one of the 5 Stages to Top 1.',
    inputSchema: {
      type: 'object',
      properties: {
        stage: { type: 'integer', minimum: 1, maximum: 5, description: 'Stage number (1 to 5)' },
        target: { type: 'string', description: 'Target description for this stage' },
        done: { type: 'boolean', description: 'Whether this stage is achieved' }
      },
      required: ['stage']
    }
  },
  {
    name: 'log_card_checkin',
    description: 'Log today daily check-in with notes or reflections, advancing the check-in streak.',
    inputSchema: {
      type: 'object',
      properties: {
        note: { type: 'string', description: 'Check-in reflection or summary of daily progress' }
      },
      required: ['note']
    }
  },
  {
    name: 'add_card_target',
    description: 'Add a new target or wish to the card.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Target title or wish' },
        deadline: { type: 'string', description: 'Target date or timeframe' }
      },
      required: ['title']
    }
  },
  {
    name: 'add_card_try',
    description: 'Record an attempted effort, experiment, outcome, or failure learning.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'What was tried' },
        result: { type: 'string', description: 'Outcome or lesson learned' },
        success: { type: 'boolean', description: 'Whether it succeeded' }
      },
      required: ['title']
    }
  },
  {
    name: 'get_card_chat_history',
    description: 'Retrieve the recent conversation history stored inside the Project Card.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'send_card_chat',
    description: 'Post a message or turn directly into the Project Card chat thread.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Message to record in card history' },
        sender: { type: 'string', description: 'Agent name (e.g. openclaw, hermes)' }
      },
      required: ['message']
    }
  },
  {
    name: 'get_laptop_health',
    description: 'Read live laptop CPU, memory, swap, temperatures, disks, battery, GPU, failed services, and open ports.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_laptop_storage',
    description: 'Read full laptop storage analysis: disk partitions, top space consumers (including ~/.hermes, ~/.openclaw, ~/.cache), Downloads breakdown, downloaded Git repos, and cleanable caches.',
    inputSchema: {
      type: 'object',
      properties: { force: { type: 'boolean', description: 'Bypass 60s cache and rescan' } }
    }
  },
  {
    name: 'get_laptop_security',
    description: 'Read laptop security posture: open listening ports (localhost vs 0.0.0.0 exposed), firewall/SSH status, failed services, and Git repo dirty/clean status.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'clean_laptop_cache',
    description: 'Safely clean whitelisted disposable caches (thumbnails, npm, pip, yarn, playwright) and return reclaimed bytes. Never touches user repos or personal files.',
    inputSchema: {
      type: 'object',
      properties: { targets: { type: 'array', items: { type: 'string' }, description: 'Optional cache ids (thumbnails, npm-cache, pip-cache, yarn-cache, playwright-cache)' } }
    }
  }
]

function loadMcpToken() {
  if (process.env.COSMIC_MCP_TOKEN) return process.env.COSMIC_MCP_TOKEN
  try { return readFileSync(join(homedir(), '.cosmic-mcp.token'), 'utf8').trim() } catch { return '' }
}

function httpRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const token = loadMcpToken()
    const payload = body ? JSON.stringify(body) : null
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: {
          'content-type': 'application/json',
          ...(token ? { 'x-mcp-token': token } : {}),
          'x-mcp-person': TARGET_PERSON_ID,
          'x-mcp-level': ACCESS_SCOPE.level,
          'x-mcp-scope': ACCESS_SCOPE.scope,
          'x-mcp-entity': ACCESS_SCOPE.entityId,
          ...(payload ? { 'content-length': Buffer.byteLength(payload) } : {})
        }
      },
      (res) => {
        let data = ''
        res.on('data', (chunk) => { data += chunk })
        res.on('end', () => {
          const parsed = (() => {
            try { return data.startsWith('{') || data.startsWith('[') ? JSON.parse(data) : data } catch { return data }
          })()
          if ((res.statusCode ?? 500) >= 400) {
            reject(new Error(`HTTP ${res.statusCode}: ${typeof parsed === 'string' ? parsed : JSON.stringify(parsed)}`))
            return
          }
          resolve({ status: res.statusCode, data: parsed })
        })
      }
    )
    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'get_project_card': {
      const res = await httpRequest('GET', `/api/profile/context?personId=${encodeURIComponent(TARGET_PERSON_ID)}`)
      const payload = typeof res.data === 'object' && res.data ? { ...res.data, accessScope: ACCESS_SCOPE } : { data: res.data, accessScope: ACCESS_SCOPE }
      return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] }
    }
    case 'update_profile_stage': {
      const res = await httpRequest('POST', '/api/profile/stage', { ...args, personId: TARGET_PERSON_ID })
      return { content: [{ type: 'text', text: `Stage ${args.stage} updated successfully.` }] }
    }
    case 'log_card_checkin': {
      const res = await httpRequest('POST', '/api/profile/checkin', { ...args, personId: TARGET_PERSON_ID })
      return { content: [{ type: 'text', text: `Check-in recorded: ${args.note}` }] }
    }
    case 'add_card_target': {
      const res = await httpRequest('POST', '/api/profile/target', { ...args, personId: TARGET_PERSON_ID })
      return { content: [{ type: 'text', text: `Target added: ${args.title}` }] }
    }
    case 'add_card_try': {
      const res = await httpRequest('POST', '/api/profile/try', { ...args, personId: TARGET_PERSON_ID })
      return { content: [{ type: 'text', text: `Try recorded: ${args.title}` }] }
    }
    case 'get_card_chat_history': {
      const res = await httpRequest('GET', `/api/profile/chats?personId=${encodeURIComponent(TARGET_PERSON_ID)}`)
      return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] }
    }
    case 'send_card_chat': {
      const res = await httpRequest('POST', '/api/profile/chat', { ...args, personId: TARGET_PERSON_ID })
      return { content: [{ type: 'text', text: `Card chat updated.` }] }
    }
    case 'get_laptop_health': {
      const res = await httpRequest('GET', '/health.json')
      return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] }
    }
    case 'get_laptop_storage': {
      const res = await httpRequest('GET', `/api/laptop/storage.json${args.force ? '?force=1' : ''}`)
      return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] }
    }
    case 'get_laptop_security': {
      const res = await httpRequest('GET', '/api/laptop/security.json')
      return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] }
    }
    case 'clean_laptop_cache': {
      const res = await httpRequest('POST', '/api/laptop/cleanup', { targets: args.targets })
      return { content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }] }
    }
    default:
      throw new Error(`Unknown tool: ${name}`)
  }
}

function sendResponse(id, result, error = null) {
  const msg = { jsonrpc: '2.0', id }
  if (error) msg.error = error
  else msg.result = result
  process.stdout.write(JSON.stringify(msg) + '\n')
}

const rl = readline.createInterface({ input: process.stdin, terminal: false })
rl.on('line', async (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  try {
    const msg = JSON.parse(trimmed)
    const { id, method, params } = msg
    if (method === 'initialize') {
      sendResponse(id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION, targetPerson: TARGET_PERSON_ID }
      })
      return
    }
    if (method === 'notifications/initialized') return
    if (method === 'tools/list') {
      sendResponse(id, { tools: TOOLS })
      return
    }
    if (method === 'tools/call') {
      const toolName = params?.name
      const toolArgs = params?.arguments ?? {}
      try {
        const result = await handleToolCall(toolName, toolArgs)
        sendResponse(id, result)
      } catch (err) {
        sendResponse(id, { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true })
      }
      return
    }
    if (id !== undefined) {
      sendResponse(id, null, { code: -32601, message: `Method not found: ${method}` })
    }
  } catch (err) {
    // silent parse drop or stderr
  }
})
