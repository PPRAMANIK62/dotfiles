'use client'

import { useState } from 'react'
import { X, Linkedin, Check, ArrowRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

interface LinkedInImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const importSteps = [
  { id: 1, title: 'Connect LinkedIn', description: 'Authorize access to your profile' },
  { id: 2, title: 'Import Data', description: 'Fetch your profile information' },
  { id: 3, title: 'Map Fields', description: 'Review and organize your data' },
  { id: 4, title: 'Complete', description: 'Your profile has been imported' }
]

const sampleData = {
  name: 'Sara Johnson',
  headline: 'Senior Software Engineer at TechCorp',
  location: 'San Francisco, CA',
  summary: 'Experienced software engineer with 8+ years in full-stack development...',
  experience: [
    {
      title: 'Senior Software Engineer',
      company: 'TechCorp',
      duration: '2022 - Present',
      description: 'Led development of microservices architecture...'
    },
    {
      title: 'Software Engineer',
      company: 'StartupXYZ',
      duration: '2020 - 2022',
      description: 'Built scalable web applications using React and Node.js...'
    }
  ],
  skills: ['JavaScript', 'React', 'Node.js', 'Python', 'AWS', 'Docker']
}

export function LinkedInImportModal({ isOpen, onClose, onSuccess }: LinkedInImportModalProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleConnect = async () => {
    setIsLoading(true)
    setCurrentStep(2)

    // Simulate OAuth flow
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 100))
      setProgress(i)
    }

    setCurrentStep(3)
    setIsLoading(false)
  }

  const handleImport = async () => {
    setIsLoading(true)
    setCurrentStep(4)

    // Simulate import process
    await new Promise(resolve => setTimeout(resolve, 1500))

    setShowConfetti(true)
    setIsLoading(false)

    // Auto close after success
    setTimeout(() => {
      onSuccess?.()
      onClose()
      setCurrentStep(1)
      setProgress(0)
      setShowConfetti(false)
    }, 2000)
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-6"
          >
            <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
              <Linkedin className="w-10 h-10 text-blue-500" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Import from LinkedIn
              </h3>
              <p className="text-muted-foreground">
                Connect your LinkedIn account to automatically import your profile information
              </p>
            </div>
            <Button onClick={handleConnect} className="w-full" size="lg">
              <Linkedin className="w-4 h-4 mr-2" />
              Connect LinkedIn Account
            </Button>
          </motion.div>
        )

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-6"
          >
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-10 h-10 text-primary" />
              </motion.div>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Importing Your Data
              </h3>
              <p className="text-muted-foreground">
                Fetching your LinkedIn profile information...
              </p>
            </div>
            <div className="space-y-2">
              <Progress value={progress} className="w-full" />
              <p className="text-sm text-muted-foreground">{progress}% complete</p>
            </div>
          </motion.div>
        )

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Review Your Information
              </h3>
              <p className="text-muted-foreground">
                Review and organize the imported data before adding to your resume
              </p>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {/* Personal Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Name</span>
                    <span className="text-sm font-medium">{sampleData.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Headline</span>
                    <span className="text-sm font-medium">{sampleData.headline}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Location</span>
                    <span className="text-sm font-medium">{sampleData.location}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Experience */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Work Experience</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {sampleData.experience.map((exp, index) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-medium text-sm">{exp.title}</h4>
                        <Badge variant="secondary" className="text-xs">
                          {exp.duration}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">{exp.company}</p>
                      <p className="text-xs text-muted-foreground">{exp.description}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Skills */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {sampleData.skills.map((skill, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Button onClick={handleImport} className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? 'Importing...' : 'Import to Resume'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        )

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <motion.div
              className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.5 }}
            >
              <Check className="w-10 h-10 text-green-400" />
            </motion.div>
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Import Successful!
              </h3>
              <p className="text-muted-foreground">
                Your LinkedIn profile has been successfully imported to your resume
              </p>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-background/80 backdrop-blur-xl"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="relative w-full max-w-2xl bg-card/95 backdrop-blur-xl border border-border rounded-xl shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex items-center gap-4">
                {importSteps.map((step, index) => (
                  <div key={step.id} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      currentStep >= step.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {currentStep > step.id ? <Check className="w-4 h-4" /> : step.id}
                    </div>
                    {index < importSteps.length - 1 && (
                      <div className={`w-8 h-px mx-2 ${
                        currentStep > step.id ? 'bg-primary' : 'bg-border'
                      }`} />
                    )}
                  </div>
                ))}
              </div>

              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-6">
              {renderStepContent()}
            </div>

            {/* Confetti Effect */}
            {showConfetti && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
                {Array.from({ length: 50 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2 h-2 bg-primary rounded-full"
                    initial={{
                      x: Math.random() * 400,
                      y: -10,
                      rotate: 0,
                    }}
                    animate={{
                      y: 500,
                      rotate: 360,
                    }}
                    transition={{
                      duration: 3,
                      delay: Math.random() * 2,
                      ease: "easeOut",
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
