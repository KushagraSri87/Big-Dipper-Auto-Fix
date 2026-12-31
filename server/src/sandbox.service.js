const DRIVERS = {
  docker: () => require("./sandbox.docker"),
  daytona: () => require("./sandbox.daytona"),
};

function load() {
  const name = (process.env.SANDBOX_DRIVER || "docker").toLowerCase();
  const get = DRIVERS[name];
  if (!get) {
    throw new Error(`Unknown SANDBOX_DRIVER "${name}". Use one of: ${Object.keys(DRIVERS).join(", ")}`);
  }
  return get();
}

function runTests(repoPath, options) {
  return load().runTests(repoPath, options);
}

module.exports = { runTests };