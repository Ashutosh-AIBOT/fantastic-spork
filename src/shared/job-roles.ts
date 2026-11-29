/** The roles the owner wants, by group in priority order (from roles-list.txt). Each profile picks its own; a job matches when its title has the role's words. */
export interface RoleGroup { id: string; title: string; roles: readonly string[] }
export const ROLE_GROUPS: readonly RoleGroup[] = [
 {
  "id": "g1",
  "title": "AI / Generative AI roles",
  "roles": [
   "AI Engineer",
   "Generative AI Engineer",
   "GenAI Engineer",
   "Applied AI Engineer",
   "Applied AI Developer",
   "AI Developer",
   "AI Software Engineer",
   "LLM Engineer",
   "LLM Developer",
   "AI Application Engineer",
   "AI Solutions Engineer",
   "AI Product Engineer",
   "AI Integration Engineer",
   "AI Automation Engineer",
   "AI Agent Engineer",
   "Agentic AI Engineer",
   "Multi-Agent Systems Engineer",
   "Conversational AI Engineer",
   "Intelligent Automation Engineer",
   "AI Workflow Engineer",
   "Prompt Engineer",
   "RAG Engineer",
   "Retrieval Engineer",
   "NLP Engineer"
  ]
 },
 {
  "id": "g2",
  "title": "Machine Learning / Data Science roles",
  "roles": [
   "Machine Learning Engineer",
   "ML Engineer",
   "AI/ML Engineer",
   "AI/ML Developer",
   "Applied Machine Learning Engineer",
   "Deep Learning Engineer",
   "NLP/ML Engineer",
   "Junior Data Scientist",
   "Data Scientist",
   "Research Engineer",
   "AI Research Engineer"
  ]
 },
 {
  "id": "g3",
  "title": "Full-Stack Development roles",
  "roles": [
   "Full Stack Developer",
   "Full Stack Engineer",
   "AI Full Stack Developer",
   "AI Full Stack Engineer",
   "Generative AI Full Stack Developer",
   "Full Stack AI Engineer",
   "React Developer",
   "React.js Developer",
   "Next.js Developer",
   "JavaScript Developer",
   "TypeScript Developer",
   "Product Engineer",
   "Software Product Engineer",
   "Web Application Developer",
   "Application Developer"
  ]
 },
 {
  "id": "g4",
  "title": "Backend / Python Development roles",
  "roles": [
   "Python Developer",
   "Python Backend Developer",
   "Python Engineer",
   "Backend Developer",
   "Backend Engineer",
   "Software Backend Engineer",
   "API Developer",
   "API Engineer",
   "FastAPI Developer",
   "Django Developer",
   "Flask Developer",
   "Node.js Developer",
   "Node.js Backend Developer",
   "Server-Side Developer",
   "Integration Engineer",
   "Microservices Developer",
   "Cloud Backend Developer"
  ]
 },
 {
  "id": "g5",
  "title": "Software Engineering / General Development roles",
  "roles": [
   "Software Engineer",
   "Software Developer",
   "Software Development Engineer (SDE)",
   "SDE I",
   "Associate Software Engineer",
   "Junior Software Engineer",
   "Application Software Engineer",
   "Product Software Engineer",
   "Software Engineer",
   "Software Engineer",
   "Software Engineer",
   "Software Engineer",
   "Software Engineer",
   "Software Engineer",
   "Software Engineer"
  ]
 },
 {
  "id": "g6",
  "title": "RAG, LLM Infrastructure, and AI Platform roles",
  "roles": [
   "RAG Developer",
   "RAG Application Engineer",
   "LLM Application Developer",
   "LLM Application Engineer",
   "LLM Integration Engineer",
   "AI Platform Engineer",
   "AI Infrastructure Engineer",
   "Vector Database Engineer",
   "AI Systems Engineer",
   "AI Orchestration Engineer",
   "LLM Workflow Developer",
   "AI Solutions Developer",
   "Enterprise AI Developer",
   "AI Backend Engineer"
  ]
 },
 {
  "id": "g7",
  "title": "Cloud, Deployment, and Automation roles",
  "roles": [
   "Cloud Application Developer",
   "Cloud Software Engineer",
   "AWS Developer",
   "Azure Developer",
   "AI Cloud Engineer",
   "Cloud Integration Engineer",
   "Deployment Engineer",
   "Automation Developer",
   "Workflow Automation Engineer",
   "Backend Automation Engineer"
  ]
 }
]
export const ALL_ROLES: readonly string[] = ROLE_GROUPS.flatMap((g) => g.roles)
