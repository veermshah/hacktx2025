import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    )

    // Fetch all active rules
    const { data: rules, error } = await supabase
      .from('rules')
      .select('*')
      .eq('status', 'active')

    if (error) {
      throw error
    }

    const results = []

    for (const rule of rules || []) {
      const ruleData = rule.rule // The actual rule data is in the 'rule' JSONB column
      const shouldExecute = await checkRuleConditions(ruleData)
      
      if (shouldExecute) {
        const executionResult = await executeRule(ruleData)
        results.push({
          ruleId: rule.id,
          ruleName: ruleData.name || 'Unnamed Rule',
          executed: true,
          result: executionResult
        })
      } else {
        results.push({
          ruleId: rule.id,
          ruleName: ruleData.name || 'Unnamed Rule',
          executed: false,
          reason: 'Conditions not met'
        })
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Error in rule engine:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

async function checkRuleConditions(rule: any): Promise<boolean> {
  const now = new Date()
  const marketOpen = new Date()
  marketOpen.setHours(9, 30, 0, 0) // 9:30 AM ET (adjust for timezone)

  switch (rule.type) {
    case 'time-based':
      // Execute at specific time before market open
      return now >= marketOpen && rule.conditions?.time === 'pre-market'
    
    case 'market-condition':
      // Check market data (simplified - you'd integrate with Alpaca)
      // For demo, just check if it's a weekday
      const day = now.getDay()
      return day >= 1 && day <= 5 // Monday to Friday
    
    case 'conversational':
      // Use AI to analyze conversation (simplified)
      return rule.conditions?.trigger === 'positive-sentiment'
    
    default:
      return false
  }
}

async function executeRule(rule: any): Promise<any> {
  switch (rule.type) {
    case 'time-based':
      // Place a trade via Alpaca
      return await placeTrade(rule.actions)
    
    case 'market-condition':
      // Send notification or execute action
      return { action: 'notification_sent', message: 'Market condition met' }
    
    case 'conversational':
      // Use Gemini for analysis
      return await analyzeWithAI(rule.conditions)
    
    default:
      return { action: 'unknown', message: 'Rule type not supported' }
  }
}

async function placeTrade(actions: any): Promise<any> {
  // Integrate with Alpaca API
  // This is a placeholder - you'd use your alpaca.ts logic
  const ALPACA_API_KEY = Deno.env.get('ALPACA_API_KEY')
  const ALPACA_SECRET_KEY = Deno.env.get('ALPACA_SECRET_KEY')
  
  if (!ALPACA_API_KEY || !ALPACA_SECRET_KEY) {
    return { error: 'Alpaca credentials not configured' }
  }

  // Placeholder trade execution
  return {
    action: 'trade_placed',
    symbol: actions.symbol || 'AAPL',
    quantity: actions.quantity || 1,
    side: actions.side || 'buy'
  }
}

async function analyzeWithAI(conditions: any): Promise<any> {
  // Integrate with Gemini API
  // This is a placeholder - you'd use your gemini.ts logic
  const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')
  
  if (!GEMINI_API_KEY) {
    return { error: 'Gemini API key not configured' }
  }

  // Placeholder AI analysis
  return {
    action: 'ai_analysis',
    sentiment: 'positive',
    recommendation: 'buy'
  }
}