CREATE TABLE IF NOT EXISTS messages (                                                                                              
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,                                                                                 
      session_id TEXT NOT NULL,                                                                                                      
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),                                                                      
      content TEXT NOT NULL,                                                                                                         
      sources JSONB,                                                                                                                 
      created_at TIMESTAMPTZ DEFAULT NOW()                                                                                           
  );                                                                                                                                 
  
  CREATE TABLE IF NOT EXISTS predictions (                                                                                           
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,        
      session_id TEXT NOT NULL,
      case_type TEXT NOT NULL,
      description TEXT NOT NULL,
      prediction TEXT NOT NULL CHECK (prediction IN ('favourable', 'unfavourable', 'unclear')),
      confidence FLOAT NOT NULL,                                                                                                     
      shap_data JSONB,                                                                                                               
      created_at TIMESTAMPTZ DEFAULT NOW()                                                                                           
  );                                                                                                                                 
                                                            
  CREATE TABLE IF NOT EXISTS lawyers (                                                                                               
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,        
      name TEXT NOT NULL,                                                                                                            
      specialization TEXT NOT NULL,                                                                                                  
      experience_years INT NOT NULL,                                                                                                 
      win_rate FLOAT NOT NULL,                                                                                                       
      jurisdiction TEXT,                                    
      location TEXT,
      contact TEXT
  );

  CREATE TABLE IF NOT EXISTS courts (                                                                                                
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      name TEXT NOT NULL,                                                                                                            
      type TEXT NOT NULL,                                   
      jurisdiction TEXT,
      address TEXT,
      case_types TEXT[]
  );

  CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);                                                           
  CREATE INDEX IF NOT EXISTS idx_predictions_session ON predictions(session_id);
  CREATE INDEX IF NOT EXISTS idx_lawyers_specialization ON lawyers(specialization);                                                  
  CREATE INDEX IF NOT EXISTS idx_lawyers_location ON lawyers(location);                                                              
                                                                                                                                     
  ALTER TABLE messages ENABLE ROW LEVEL SECURITY;                                                                                    
  ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;                                                                                 
  ALTER TABLE lawyers ENABLE ROW LEVEL SECURITY;                                                                                     
  ALTER TABLE courts ENABLE ROW LEVEL SECURITY;                                                                                      
                                                                                                                                     
  CREATE POLICY "Allow all on messages" ON messages FOR ALL USING (true) WITH CHECK (true);                                          
  CREATE POLICY "Allow all on predictions" ON predictions FOR ALL USING (true) WITH CHECK (true);                                    
  CREATE POLICY "Allow all on lawyers" ON lawyers FOR ALL USING (true) WITH CHECK (true);                                            
  CREATE POLICY "Allow all on courts" ON courts FOR ALL USING (true) WITH CHECK (true);

  -- Users table for auth & user management
  CREATE TABLE IF NOT EXISTS users (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      password_hash TEXT,
      plan TEXT DEFAULT 'Free',
      status TEXT DEFAULT 'active',
      referral_code TEXT UNIQUE,
      referred_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Allow all on users" ON users FOR ALL USING (true) WITH CHECK (true);
