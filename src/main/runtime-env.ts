// Must be the first import of the main process. Reading many websites at once looks up many host names at once; Node does that on a small thread pool (4 by default),
// and a few slow or dead names then hold up every other read until they time out. A bigger pool keeps one bad host from stalling the rest.
process.env.UV_THREADPOOL_SIZE ||= '64'
