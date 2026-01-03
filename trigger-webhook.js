import http from 'http';

// Sample profile data to send to webhook
const sampleData = {
  title: "Senior React Developer",
  description: "Looking for someone to build a real-time dashboard with React and Node.js",
  image: "https://picsum.photos/seed/freelancer1/400/300",
  category: "Development",
  budget: "$5000-$10000",
  timeline: "2 weeks",
  skills: ["React", "Node.js", "TypeScript"]
};

const webhookUrl = "http://localhost:3001/api/webhook";

const options = new URL(webhookUrl);

const req = http.request({
  hostname: options.hostname,
  port: options.port,
  path: options.pathname,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  }
}, (res) => {
  console.log(`Status: ${res.statusCode}`);
  
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      console.log('Response:', JSON.parse(data));
    } catch {
      console.log('Response:', data);
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

console.log('Sending sample data to webhook...');
console.log('Data:', JSON.stringify(sampleData, null, 2));

req.write(JSON.stringify(sampleData));
req.end();
