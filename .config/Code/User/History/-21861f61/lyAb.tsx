'use client'

import { useState } from 'react'

import { ArrowLeft, ArrowRight, Download, Upload, FileText, Zap, Target, Eye } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

const steps = [
  { id: 'import', title: 'Import Data', description: 'Upload or import your info', icon: Upload },
  { id: 'analysis', title: 'Job Analysis', description: 'AI analyzes job requirements', icon: Target },
  { id: 'generate', title: 'AI Content', description: 'Generate optimized content', icon: Zap },
  { id: 'template', title: 'Template', description: 'Choose your design', icon: FileText },
  { id: 'review', title: 'Review', description: 'Final review and export', icon: Download },
]

function ResumeBuilder() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [formData, setFormData] = useState({
    jobTitle: '',
    company: '',
    jobDescription: '',
    personalInfo: '',
    experience: '',
    skills: ''
  })

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const simulateAIGeneration = async () => {
    setIsGenerating(true)
    setGenerationProgress(0)

    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200))
      setGenerationProgress(i)
    }

    setIsGenerating(false)
    handleNext()
  }

  const renderStepContent = () => {
    const currentStepData = steps[currentStep]

    switch (currentStep) {
      case 0: // Import
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Import Your Information
              </h2>
              <p className="text-muted-foreground mb-8">
                Choose how you'd like to get started with your resume
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Card className="cursor-pointer text-center h-full">
                  <CardContent className="p-6">
                    <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Upload className="text-primary" size={24} />
                    </div>
                    <CardTitle className="mb-2">Upload Resume</CardTitle>
                    <CardDescription>
                      Upload your existing resume to improve it
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Card className="cursor-pointer text-center h-full">
                  <CardContent className="p-6">
                    <div className="w-16 h-16 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <FileText className="text-accent" size={24} />
                    </div>
                    <CardTitle className="mb-2">Paste Text</CardTitle>
                    <CardDescription>
                      Copy and paste your resume content
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Card className="cursor-pointer text-center h-full" onClick={handleNext}>
                  <CardContent className="p-6">
                    <div className="w-16 h-16 bg-green-500/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Zap className="text-green-400" size={24} />
                    </div>
                    <CardTitle className="mb-2">Start Fresh</CardTitle>
                    <CardDescription className="mb-4">
                      Fill out your information step by step with AI assistance
                    </CardDescription>
                    <Button onClick={handleNext} className="w-full">
                      Continue
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        )

      case 1: // Job Analysis
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Job Analysis
              </h2>
              <p className="text-muted-foreground mb-8">
                Tell us about the job you're targeting
              </p>
            </div>

            <div className="max-w-lg mx-auto space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Target Job Title</label>
                <Input
                  placeholder="e.g., Senior Software Engineer"
                  value={formData.jobTitle}
                  onChange={(e) => handleInputChange('jobTitle', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Target Company (Optional)</label>
                <Input
                  placeholder="e.g., Google, Microsoft, Startup"
                  value={formData.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Job Description</label>
                <Textarea
                  placeholder="Paste the job description here..."
                  className="min-h-32"
                  value={formData.jobDescription}
                  onChange={(e) => handleInputChange('jobDescription', e.target.value)}
                />
              </div>
            </div>
          </motion.div>
        )

      case 2: // AI Generation
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                AI Content Generation
              </h2>
              <p className="text-muted-foreground mb-8">
                Our AI will optimize your resume content
              </p>
            </div>

            {isGenerating ? (
              <div className="max-w-md mx-auto space-y-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Zap className="text-primary animate-pulse" size={24} />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">
                    Generating optimized content...
                  </h3>
                  <p className="text-muted-foreground text-sm mb-4">
                    This may take a few moments
                  </p>
                </div>

                <Progress value={generationProgress} className="w-full" />
                <p className="text-center text-sm text-muted-foreground">
                  {generationProgress}% complete
                </p>
              </div>
            ) : (
              <div className="max-w-md mx-auto text-center">
                <Button onClick={simulateAIGeneration} size="lg" className="w-full">
                  <Zap className="w-4 h-4 mr-2" />
                  Generate AI Content
                </Button>
              </div>
            )}
          </motion.div>
        )

      case 3: // Template Selection
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Choose Your Template
              </h2>
              <p className="text-muted-foreground mb-8">
                Select a design that fits your style
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {['Modern Professional', 'Creative Bold', 'Executive Classic'].map((template, index) => (
                <motion.div key={template} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Card className="cursor-pointer">
                    <CardContent className="p-4">
                      <div className="aspect-[3/4] bg-muted/50 rounded-lg mb-4 flex items-center justify-center">
                        <FileText className="text-muted-foreground" size={48} />
                      </div>
                      <CardTitle className="text-sm">{template}</CardTitle>
                      <CardDescription className="text-xs">
                        Perfect for {index === 0 ? 'tech roles' : index === 1 ? 'creative fields' : 'senior positions'}
                      </CardDescription>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )

      case 4: // Review
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Review & Export
              </h2>
              <p className="text-muted-foreground mb-8">
                Your resume is ready! Review and download
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Resume Preview</h3>
                    <Badge variant="secondary" className="bg-green-500/10 text-green-400">
                      ATS Score: 92%
                    </Badge>
                  </div>

                  <div className="aspect-[3/4] bg-muted/50 rounded-lg mb-6 flex items-center justify-center">
                    <Eye className="text-muted-foreground" size={48} />
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1">
                      <Eye className="w-4 h-4 mr-2" />
                      Preview
                    </Button>
                    <Button className="flex-1">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => router.push('/dashboard')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>

            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Step {currentStep + 1} of {steps.length}
              </span>
              <Progress value={(currentStep / (steps.length - 1)) * 100} className="w-32" />
            </div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="border-b border-border bg-card/30 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon
              const isActive = index === currentStep
              const isCompleted = index < currentStep

              return (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center gap-3 ${isActive ? 'text-primary' : isCompleted ? 'text-green-400' : 'text-muted-foreground'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isActive ? 'bg-primary text-primary-foreground' :
                      isCompleted ? 'bg-green-500 text-white' :
                      'bg-muted'
                    }`}>
                      <Icon size={16} />
                    </div>
                    <div className="hidden md:block">
                      <div className="font-medium text-sm">{step.title}</div>
                      <div className="text-xs opacity-70">{step.description}</div>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-8 h-px mx-4 ${isCompleted ? 'bg-green-400' : 'bg-border'}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {renderStepContent()}
      </div>

      {/* Navigation */}
      <div className="border-t border-border bg-card/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 0}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            <Button
              onClick={handleNext}
              disabled={currentStep === steps.length - 1}
            >
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResumeBuilder
