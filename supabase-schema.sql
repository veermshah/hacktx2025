-- Create the rules table in Supabase
-- Run this SQL in your Supabase SQL Editor

-- Create the rules table
CREATE TABLE IF NOT EXISTS public.rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rule JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the rule_executions table to track when rules are executed
CREATE TABLE IF NOT EXISTS public.rule_executions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    rule_id UUID NOT NULL REFERENCES public.rules(id) ON DELETE CASCADE,
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    condition_met BOOLEAN NOT NULL DEFAULT false,
    executed BOOLEAN NOT NULL DEFAULT false,
    success BOOLEAN NOT NULL DEFAULT false,
    message TEXT,
    order_details JSONB,
    error TEXT
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS rules_user_id_idx ON public.rules(user_id);
CREATE INDEX IF NOT EXISTS rules_status_idx ON public.rules(status);
CREATE INDEX IF NOT EXISTS rules_created_at_idx ON public.rules(created_at DESC);
CREATE INDEX IF NOT EXISTS rule_executions_rule_id_idx ON public.rule_executions(rule_id);
CREATE INDEX IF NOT EXISTS rule_executions_executed_at_idx ON public.rule_executions(executed_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rule_executions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to allow re-running this script)
DROP POLICY IF EXISTS "Users can view their own rules" ON public.rules;
DROP POLICY IF EXISTS "Users can insert their own rules" ON public.rules;
DROP POLICY IF EXISTS "Users can update their own rules" ON public.rules;
DROP POLICY IF EXISTS "Users can delete their own rules" ON public.rules;
DROP POLICY IF EXISTS "Users can view their own rule executions" ON public.rule_executions;
DROP POLICY IF EXISTS "Service can insert execution logs" ON public.rule_executions;

-- Create policies for RLS - rules table
-- Users can only see their own rules
CREATE POLICY "Users can view their own rules"
    ON public.rules
    FOR SELECT
    USING (auth.uid() = user_id);

-- Users can insert their own rules
CREATE POLICY "Users can insert their own rules"
    ON public.rules
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own rules
CREATE POLICY "Users can update their own rules"
    ON public.rules
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own rules
CREATE POLICY "Users can delete their own rules"
    ON public.rules
    FOR DELETE
    USING (auth.uid() = user_id);

-- Create policies for RLS - rule_executions table
-- Users can view executions of their own rules
CREATE POLICY "Users can view their own rule executions"
    ON public.rule_executions
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.rules
            WHERE rules.id = rule_executions.rule_id
            AND rules.user_id = auth.uid()
        )
    );

-- Service role can insert execution logs
CREATE POLICY "Service can insert execution logs"
    ON public.rule_executions
    FOR INSERT
    WITH CHECK (true);

-- Grant necessary permissions
GRANT ALL ON public.rules TO authenticated;
GRANT ALL ON public.rules TO service_role;
GRANT ALL ON public.rule_executions TO authenticated;
GRANT ALL ON public.rule_executions TO service_role;

