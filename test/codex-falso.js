#!/usr/bin/env node
if (process.argv[2] === 'login') { console.error('Logged in using ChatGPT'); process.exit(); }
process.stdin.on('data', () => { }).on('end', () => console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'Segunda opinión.' } })));
