import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation'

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

export default AuthPage;
