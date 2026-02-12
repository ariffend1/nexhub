
// Native fetch in Node 18+

async function main() {
    const baseUrl = 'http://localhost:3000';

    // 1. Get CSRF Token
    console.log('Fetching CSRF...');
    const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
    const csrfData = await csrfRes.json();
    const csrfToken = csrfData.csrfToken;
    console.log('CSRF Token:', csrfToken);

    // 2. Login
    console.log('Attempting Login...');
    const params = new URLSearchParams();
    params.append('email', 'test.admin@nexhub.local');
    params.append('password', 'Start123!');
    params.append('csrfToken', csrfToken);
    params.append('json', 'true');

    const loginRes = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Cookie': csrfRes.headers.get('set-cookie') // Important!
        },
        body: params
    });

    console.log('Login Status:', loginRes.status);
    const text = await loginRes.text();
    console.log('Login Body:', text);
}

main().catch(console.error);
