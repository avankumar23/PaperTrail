const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '..', '.env');

if (!fs.existsSync(envPath)) {
  fs.writeFileSync(
    envPath,
    [
      'DATABASE_URL="file:./papertrail.db"',
      'PORT=3000',
      'APP_TODAY="2027-01-11"',
      '',
    ].join('\n'),
  );

  console.log('Environment file created.');
} else {
  console.log('Existing environment file preserved.');
}