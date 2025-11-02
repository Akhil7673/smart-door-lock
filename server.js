const express = require('express');
const axios = require('axios');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Store ESP IP in memory (will be updated by ESP itself)
let espIp = process.env.ESP_IP || 'http://192.168.1.100';

// Password protection
const PASSWORD = process.env.DASHBOARD_PASSWORD || 'admin123';

// Serve dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Check if ESP is online
app.get('/api/status', async (req, res) => {
    try {
        console.log(`Checking ESP status at: ${espIp}/status`);
        const response = await axios.get(`${espIp}/status`, { timeout: 5000 });
        res.json({ status: 'online', message: response.data });
    } catch (error) {
        console.log(`ESP offline: ${error.message}`);
        res.json({ status: 'offline', message: 'ESP not reachable' });
    }
});

// Control lock (with password verification)
app.post('/api/control', async (req, res) => {
    const { action, password } = req.body;
    
    console.log(`Control request: ${action}`);
    
    if (password !== PASSWORD) {
        console.log('Invalid password attempt');
        return res.status(401).json({ error: 'Invalid password' });
    }

    try {
        let endpoint = action === 'open' ? '/open' : '/close';
        console.log(`Sending command to ESP: ${espIp}${endpoint}`);
        
        const response = await axios.get(`${espIp}${endpoint}`, { timeout: 10000 });
        res.json({ success: true, message: response.data });
    } catch (error) {
        console.log(`ESP control error: ${error.message}`);
        res.json({ success: false, message: 'Failed to communicate with ESP' });
    }
});

// UPDATE ESP IP - THIS IS HOW ESP TELLS US ITS IP ADDRESS
app.post('/api/update-ip', (req, res) => {
    const { ip, secret } = req.body;
    console.log(`IP update request: ${ip}`);
    
    if (secret === process.env.UPDATE_SECRET) {
        espIp = `http://${ip}`;
        console.log(`✅ ESP IP updated to: ${espIp}`);
        res.json({ success: true, message: 'IP updated successfully' });
    } else {
        console.log('❌ Invalid secret for IP update');
        res.status(401).json({ error: 'Invalid secret' });
    }
});

// Get current ESP IP (for debugging)
app.get('/api/current-ip', (req, res) => {
    res.json({ currentIp: espIp });
});

app.listen(PORT, () => {
    console.log(`🚀 Dashboard running on port ${PORT}`);
    console.log(`📡 Waiting for ESP to register...`);
});