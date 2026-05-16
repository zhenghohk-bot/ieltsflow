'use client'

import { useEffect } from 'react'
import { useTheme } from 'next-themes'
import { createClient } from '@/lib/supabase/client'

export function useThemeSync() {
  const { setTheme } = useTheme()
  const supabase = createClient()

  useEffect(() => {
    async function loadTheme() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('user_settings')
        .select('theme')
        .eq('user_id', user.id)
        .single()
      if (data?.theme) setTheme(data.theme)
    }
    loadTheme()
  }, [setTheme, supabase])
}
