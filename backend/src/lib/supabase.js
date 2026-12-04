const { createClient } = require('@supabase/supabase-js')

let client = null

// Cria o cliente apenas quando for usado (upload de foto).
// Assim o servidor e os testes sobem mesmo sem as variáveis do Supabase;
// só a rota de foto falha, com uma mensagem clara.
function getSupabase() {
    if (client) return client

    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!url || !key) {
        throw new Error('Supabase não configurado (defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)')
    }

    client = createClient(url, key, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    })

    return client
}

module.exports = { getSupabase }
