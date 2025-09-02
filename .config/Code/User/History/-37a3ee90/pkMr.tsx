'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

function AuthPage() {
  const router = useRouter()
  return (
    <div>
      {/* Auth logic */}
      <Button onClick={() => router.push('/dashboard')}>
        Log In
      </Button>
      <Button onClick={() => router.push('/')}>
        Back
      </Button>
    </div>
  )
}

export default AuthPage
