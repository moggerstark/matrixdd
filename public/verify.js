// API base URL - same server (relative path)
const API_BASE = '';
let token = null;
let userData = null;
let ipData = null;
let isVpn = false;

function getTokenFromUrl() {
    // Try query param first
    const urlParams = new URLSearchParams(window.location.search);
    const queryToken = urlParams.get('token');
    if (queryToken) return queryToken;
    
    // Try path /verify/:token
    const pathParts = window.location.pathname.split('/');
    const verifyIndex = pathParts.indexOf('verify');
    if (verifyIndex !== -1 && pathParts[verifyIndex + 1]) {
        return pathParts[verifyIndex + 1];
    }
    
    return null;
}

async function fetchIpInfo() {
    // Try multiple IP services for better mobile compatibility
    const ipServices = [
        {
            url: 'https://ipapi.co/json/',
            transform: (data) => data
        },
        {
            url: 'https://ipwho.is/',
            transform: (data) => ({
                ip: data.ip,
                city: data.city,
                country_name: data.country,
                org: data.connection?.org || data.connection?.isp || 'Unknown'
            })
        },
        {
            url: 'https://api.ipify.org?format=json',
            transform: async (data) => {
                // ipify only gives IP, we'll use basic info
                return {
                    ip: data.ip,
                    city: 'Unknown',
                    country_name: 'Unknown',
                    org: 'Unknown'
                };
            }
        }
    ];

    for (const service of ipServices) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
            
            const response = await fetch(service.url, { 
                signal: controller.signal,
                headers: { 'Accept': 'application/json' }
            });
            clearTimeout(timeoutId);
            
            if (!response.ok) continue;
            
            const data = await response.json();
            const result = await service.transform(data);
            
            if (result && result.ip) {
                console.log('IP fetched from:', service.url);
                return result;
            }
        } catch (error) {
            console.warn(`IP service ${service.url} failed:`, error.message);
            continue;
        }
    }

    console.error('All IP services failed');
    return null;
}

async function fetchTokenData(token) {
    try {
        const response = await fetch(`${API_BASE}/api/verify/${token}`);
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Invalid token');
        }
        return await response.json();
    } catch (error) {
        throw error;
    }
}

async function submitVerification(token, ipInfo) {
    try {
        const response = await fetch(`${API_BASE}/api/verify/${token}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                ipAddress: ipInfo.ip,
                country: ipInfo.country_name,
                city: ipInfo.city,
                isp: ipInfo.org,
                userAgent: navigator.userAgent
            })
        });
        return await response.json();
    } catch (error) {
        throw error;
    }
}

function updateStatus(icon, text, type = 'loading') {
    const statusIcon = document.getElementById('statusIcon');
    const statusEmoji = document.getElementById('statusEmoji');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const statusText = document.getElementById('statusText');
    const container = document.getElementById('mainContainer');

    statusIcon.className = `status-icon ${type}`;
    container.className = 'container';

    if (type === 'loading') {
        loadingSpinner.classList.remove('hidden');
        statusEmoji.classList.add('hidden');
    } else {
        loadingSpinner.classList.add('hidden');
        statusEmoji.classList.remove('hidden');
        statusEmoji.textContent = icon;
        
        if (type === 'success') {
            container.classList.add('success-state');
            statusIcon.classList.add('success-animation');
        } else if (type === 'error') {
            container.classList.add('error-state');
        }
    }

    statusText.textContent = text;
}

function updateUserCard(user) {
    const avatar = document.getElementById('userAvatar');
    const name = document.getElementById('userName');
    const id = document.getElementById('userId');

    if (user.avatar) {
        avatar.src = `https://cdn.discordapp.com/avatars/${user.userId}/${user.avatar}.png?size=128`;
    } else {
        const defaultAvatar = parseInt(user.discriminator || '0') % 5;
        avatar.src = `https://cdn.discordapp.com/embed/avatars/${defaultAvatar}.png`;
    }

    name.textContent = user.username || 'Unknown User';
    id.textContent = `ID: ${user.userId}`;
}

function updateIpCard(ip) {
    document.getElementById('ipAddress').textContent = ip.ip || 'Unknown';
    document.getElementById('ipLocation').textContent = `${ip.city || 'Unknown'}, ${ip.country_name || 'Unknown'}`;
    document.getElementById('ipIsp').textContent = ip.org || 'Unknown';
}

function showVpnWarning() {
    document.getElementById('vpnWarning').classList.add('show');
    document.getElementById('verifyBtn').disabled = true;
    document.getElementById('btnText').textContent = 'VPN Detected';
    updateStatus('🛡️', 'VPN/Proxy detected. Please disable it to continue.', 'warning');
}

function enableVerifyButton() {
    const btn = document.getElementById('verifyBtn');
    btn.disabled = false;
    document.getElementById('btnText').textContent = 'Verify Identity';
}

function disableVerifyButton(text = 'Processing...') {
    const btn = document.getElementById('verifyBtn');
    btn.disabled = true;
    document.getElementById('btnText').textContent = text;
}

function showError(message) {
    updateStatus('❌', message, 'error');
    disableVerifyButton('Verification Failed');
}

function showSuccess(message) {
    updateStatus('✅', message, 'success');
    disableVerifyButton('Verified!');
}

async function handleVerify() {
    if (isVpn) {
        showError('Please disable your VPN/Proxy first');
        return;
    }

    disableVerifyButton('Verifying...');
    updateStatus('', 'Verifying your identity...', 'loading');

    try {
        const result = await submitVerification(token, ipData);

        if (result.success) {
            showSuccess('Verification successful! You can now close this window and complete your withdrawal in Discord.');
        } else {
            if (result.error === 'vpn_detected') {
                showVpnWarning();
            } else if (result.error === 'alt_detected') {
                showError('Alt account detected! Your account has been banned from withdrawals.');
            } else if (result.error === 'banned') {
                showError(`You are banned from withdrawals: ${result.reason || 'Unknown reason'}`);
            } else if (result.error === 'already_used') {
                showError('This verification link has already been used. Please request a new one.');
            } else {
                showError(result.message || 'Verification failed. Please try again.');
            }
        }
    } catch (error) {
        console.error('Verification error:', error);
        showError('An error occurred. Please try again.');
    }
}

async function init() {
    token = getTokenFromUrl();

    if (!token) {
        showError('Invalid verification link. No token provided.');
        document.getElementById('userCard').classList.add('hidden');
        document.getElementById('ipInfo').classList.add('hidden');
        return;
    }

    try {
        updateStatus('', 'Loading verification data...', 'loading');
        userData = await fetchTokenData(token);

        if (!userData.success) {
            throw new Error(userData.message || 'Invalid or expired token');
        }

        updateUserCard(userData);

        updateStatus('', 'Checking your connection...', 'loading');
        ipData = await fetchIpInfo();

        if (!ipData) {
            showError('Could not verify your connection. Please try again.');
            return;
        }

        updateIpCard(ipData);

        // VPN check is now done on server-side for maximum security
        // Client just displays data and submits for verification
        
        updateStatus('🔒', 'Ready to verify. Click the button below to confirm your identity.', 'loading');
        document.getElementById('loadingSpinner').classList.add('hidden');
        document.getElementById('statusEmoji').classList.remove('hidden');
        enableVerifyButton();

    } catch (error) {
        console.error('Init error:', error);
        showError(error.message || 'Failed to load verification data');
        document.getElementById('userCard').classList.add('hidden');
        document.getElementById('ipInfo').classList.add('hidden');
    }
}

document.getElementById('verifyBtn').addEventListener('click', handleVerify);

init();