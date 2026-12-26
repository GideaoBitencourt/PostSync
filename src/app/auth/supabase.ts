import { createClient } from '@supabase/supabase-js';

// A chave "publishable" foi feita para ficar no navegador: quem protege os dados é o RLS
// que você criou no banco. NUNCA coloque aqui a chave "secret" (ou "service_role").
const SUPABASE_URL = 'https://npgaxqpytzcznxfserrx.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_-GH_A_oeoIFF2z5umwFZ_Q_AB9oKZ1r';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);