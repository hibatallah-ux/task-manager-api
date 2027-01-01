const fs = require('fs');
const path = require('path');
function readData(fileName) {
  const filePath = path.join(__dirname, 'data', fileName);
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content);
}
function writeData(fileName, data) {
  const filePath = path.join(__dirname, 'data', fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}
module.exports = { readData, writeData };
