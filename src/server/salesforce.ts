import axios from 'axios';

let sfToken: string | null = null;
let sfInstanceUrl: string | null = null;
let sfTokenExpiry: number = 0;

export async function getSalesforceClient() {
  if (sfToken && Date.now() < sfTokenExpiry) {
    return { token: sfToken, instanceUrl: sfInstanceUrl };
  }

  const loginUrl = process.env.SALESFORCE_LOGIN_URL || 'https://computing-ability-6555.my.salesforce-sites.com';
  const clientId = process.env.SALESFORCE_CLIENT_ID;
  const clientSecret = process.env.SALESFORCE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Missing Salesforce Connected App credentials in environment.');
  }

  const params = new URLSearchParams();
  params.append('grant_type', 'client_credentials');
  params.append('client_id', clientId);
  params.append('client_secret', clientSecret);

  try {
    const response = await axios.post(`${loginUrl}/services/oauth2/token`, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    sfToken = response.data.access_token;
    sfInstanceUrl = process.env.SALESFORCE_INSTANCE_URL || response.data.instance_url || loginUrl;
    // Salesforce tokens usually last a few hours, setting early expiry to 1 hour
    sfTokenExpiry = Date.now() + 60 * 60 * 1000;
    
    return { token: sfToken, instanceUrl: sfInstanceUrl };
  } catch (error: any) {
    console.error('Failed to authenticate with Salesforce:', error?.response?.data || error.message);
    throw new Error('Salesforce authentication failed');
  }
}

export async function executeSoql(query: string) {
  const { token, instanceUrl } = await getSalesforceClient();
  let rawApiVersion = process.env.SALESFORCE_API_VERSION || 'v60.0';
  const apiVersion = rawApiVersion.startsWith('v') ? rawApiVersion : `v${rawApiVersion}`;
  const cleanInstanceUrl = instanceUrl ? instanceUrl.replace(/\/+$/, '') : '';
  const url = `${cleanInstanceUrl}/services/data/${apiVersion}/query`;
  
  try {
    const response = await axios.get(url, {
      params: { q: query },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.records;
  } catch (error: any) {
    console.error(`SOQL execution failed for URL: ${url}`, error?.response?.data || error.message);
    throw error;
  }
}
