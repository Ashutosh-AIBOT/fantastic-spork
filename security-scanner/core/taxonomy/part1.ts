import type { MalwareCategory } from './types'

export const TAXONOMY_PART_1: readonly MalwareCategory[] = [
  {
    id: 'supply-chain-repos',
    num: 1,
    title: 'Supply-Chain & Package-Manager',
    description: 'Malicious install hooks, compromised lockfiles, typosquats, and poisoned repositories.',
    threatLevel: 'Critical',
    threatTypes: [
      'PolinRider',
      'npm preinstall/postinstall worms',
      'PyPI setup.py trojans',
      'typosquatting',
      'dependency confusion',
      'compromised lockfiles'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['scan-mac-linux.sh', 'guarddog', 'osv-scanner', 'trivy'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_repo_supply_chain',
    aliases: ['supply-chain']
  },
  {
    id: 'ide-workspace-trojans',
    num: 2,
    title: 'IDE, Workspace & Dev-Tool Trojans',
    description: 'Auto-executing workspace tasks, poisoned build configs, and hidden hook droppers.',
    threatLevel: 'Critical',
    threatTypes: [
      '.vscode/tasks.json folderOpen',
      'poisoned eslint config',
      'poisoned vite/esbuild/tailwind config',
      '200+ whitespace-padded payloads',
      'fake font droppers (fa-solid-*.woff2)',
      '.git/hooks backdoors'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['scan-mac-linux.sh', 'yara', 'gitleaks'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_ide_workspace',
    aliases: ['ide-workspace']
  },
  {
    id: 'ai-agent-threats',
    num: 3,
    title: 'AI / LLM / MCP / Agent-Skill Threats',
    description: 'Prompt injection in skill files, rogue MCP servers, and credential harvesting tools.',
    threatLevel: 'Critical',
    threatTypes: [
      'poisoned SKILL.md prompt injection',
      'malicious MCP tool handlers',
      'RAG exfiltration',
      '.env/API-key harvesters',
      'rogue agent skill scripts'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['gitleaks', 'yara', 'scan-mac-linux.sh'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_agent_and_mcp_config',
    aliases: ['ai-llm-mcp']
  },
  {
    id: 'ci-cd-pipelines',
    num: 4,
    title: 'CI/CD & GitHub Actions Hijacking',
    description: 'Unpinned actions, pull_request_target abuse, and secret-stealing workflow steps.',
    threatLevel: 'Critical',
    threatTypes: [
      'GitHub Action tag hijacking',
      'pull_request_target injection',
      'self-hosted runner persistence',
      'CI secret exfiltration',
      'poisoned release artifacts'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['gitleaks', 'trivy', 'osv-scanner'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_ci_workflows',
    aliases: []
  },
  {
    id: 'ml-model-serialization',
    num: 5,
    title: 'ML Model Deserialization & Pickles',
    description: 'Arbitrary code execution embedded inside pickle, PyTorch, or Keras model weights.',
    threatLevel: 'Critical',
    threatTypes: [
      'malicious .pkl/.pt/.bin deserialization',
      'Keras Lambda layer code execution',
      'ONNX custom operator payloads',
      'Safetensors metadata tampering',
      'HuggingFace hub weight trojans'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['modelscan', 'yara', 'clamav'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_ml_model',
    aliases: []
  }
]
