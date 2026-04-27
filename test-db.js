const mysql = require('mysql2/promise');

async function test() {
  try {
    const db = await mysql.createPool({
      host: "localhost",
      user: "root",
      password: "",
      database: "butuan_market",
    });
    const [rows] = await db.execute('SELECT COUNT(*) as count FROM markets');
    console.log('Success! Market count:', rows[0].count);
    await db.end();
  } catch (err) {
    console.error('Connection failed:', err.message);
  }
}

test();
