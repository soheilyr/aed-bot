module.exports = {
  apps: [
    {
      name: 'aed-bot',
      script: 'src/index.js',
      cwd: __dirname,
      instances: 1, // long polling allows exactly one instance
      exec_mode: 'fork',
      autorestart: true,
      exp_backoff_restart_delay: 2000,
      max_memory_restart: '300M',
      kill_timeout: 10000,
      env: { NODE_ENV: 'production' },
      out_file: 'logs/out.log',
      error_file: 'logs/error.log',
    },
  ],
};
