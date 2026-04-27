import mysql from "mysql2/promise";

// Create a connection pool for better performance and to handle multiple connections
export const db = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "butuan_market",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
