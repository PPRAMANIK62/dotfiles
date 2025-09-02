'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Download, Upload, FileText, Zap, Target, Eye, Linkedin, Save } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
      setCompletedSteps([...completedSteps, currentStep])
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleStepClick = (stepIndex: number) => {
    if (stepIndex <= currentStep || completedSteps.includes(stepIndex)) {
      setCurrentStep(stepIndex)
    }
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

  const templates = [
    {
      id: 1,
      name: 'Modern Professional',
      description: 'Clean and contemporary design perfect for tech roles',
      preview: '/api/placeholder/200/260',
      color: 'blue',
    },
    {
      id: 2,
      name: 'Creative Bold',
      description: 'Eye-catching design for creative professionals',
      preview: '/api/placeholder/200/260',
      color: 'purple',
    },
    {
      id: 3,
      name: 'Executive Classic',
      description: 'Traditional and sophisticated for senior positions',
      preview: '/api/placeholder/200/260',
      color: 'neutral',
    },
    {
      id: 4,
      name: 'Minimalist Clean',
      description: 'Simple and elegant with focus on content',
      preview: '/api/placeholder/200/260',
      color: 'green',
    },
  ]

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Import Data
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-neutral-900 mb-4">
                Let's start building your resume
              </h2>
              <p className="text-neutral-600">
                Choose how you'd like to begin. You can always add more information later.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <Card
                className="cursor-pointer text-center"
                onClick={() => setShowLinkedInModal(true)}
              >
                <div className="p-6">
                  <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Linkedin className="text-blue-600" size={24} />
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">
                    Import from LinkedIn
                  </h3>
                  <p className="text-neutral-600 text-sm">
                    Automatically import your profile information and work experience
                  </p>
                </div>
              </Card>

              <Card className="cursor-pointer text-center">
                <div className="p-6">
                  <div className="w-16 h-16 bg-green-50 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Upload className="text-green-600" size={24} />
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">
                    Upload Resume
                  </h3>
                  <p className="text-neutral-600 text-sm">
                    Upload your existing resume and we'll help you improve it
                  </p>
                </div>
              </Card>
            </div>

            <div className="text-center">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-neutral-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-neutral-50 text-neutral-500">or</span>
                </div>
              </div>
            </div>

            <Card className="max-w-md mx-auto">
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-50 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FileText className="text-purple-600" size={24} />
                </div>
                <h3 className="font-semibold text-neutral-900 mb-2">
                  Start from Scratch
                </h3>
                <p className="text-neutral-600 text-sm mb-4">
                  Fill out your information step by step with AI assistance
                </p>
                <Button variant="primary" onClick={handleNext}>
                  Continue
                </Button>
              </div>
            </Card>
          </div>
        )

      case 1: // Analysis
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-neutral-900 mb-4">
                Tell us about your target role
              </h2>
              <p className="text-neutral-600">
                This helps our AI tailor your resume for maximum impact
              </p>
            </div>

            <div className="max-w-lg mx-auto space-y-6">
              <Input
                label="Target Job Title"
                placeholder="e.g., Senior Software Engineer"
              />
              <Input
                label="Target Company (Optional)"
                placeholder="e.g., Google, Microsoft, Startup"
              />
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Job Description (Optional)
                </label>
                <textarea
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={6}
                  placeholder="Paste the job description to optimize your resume for this specific role..."
                />
              </div>
            </div>
          </div>
        )

      case 2: // AI Generation
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-neutral-900 mb-4">
                {isGenerating ? 'AI is optimizing your resume...' : 'Ready to generate your resume?'}
              </h2>
              <p className="text-neutral-600">
                {isGenerating
                  ? 'Our AI is analyzing your background and creating optimized content'
                  : 'Our AI will create compelling, ATS-optimized content based on your information'}
              </p>
            </div>

            {isGenerating
              ? (
                  <div className="max-w-md mx-auto space-y-6">
                    <div className="text-center">
                      <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Zap className="text-blue-600 animate-pulse" size={32} />
                      </div>
                    </div>

                    <ProgressBar
                      value={generationProgress}
                      showValue
                      color="blue"
                    />

                    <div className="text-center text-sm text-neutral-600">
                      {generationProgress < 30 && 'Analyzing your experience...'}
                      {generationProgress >= 30 && generationProgress < 60 && 'Optimizing for ATS...'}
                      {generationProgress >= 60 && generationProgress < 90 && 'Crafting compelling content...'}
                      {generationProgress >= 90 && 'Finalizing your resume...'}
                    </div>
                  </div>
                )
              : (
                  <div className="max-w-md mx-auto">
                    <Card>
                      <div className="text-center p-8">
                        <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <Zap className="text-blue-600" size={24} />
                        </div>
                        <h3 className="font-semibold text-neutral-900 mb-4">
                          AI Resume Generation
                        </h3>
                        <ul className="text-sm text-neutral-600 space-y-2 mb-6 text-left">
                          <li>✓ ATS-optimized keywords</li>
                          <li>✓ Impact-focused bullet points</li>
                          <li>✓ Industry-specific language</li>
                          <li>✓ Quantified achievements</li>
                        </ul>
                        <Button
                          variant="primary"
                          size="lg"
                          onClick={simulateAIGeneration}
                        >
                          Generate My Resume
                          <Zap size={16} />
                        </Button>
                      </div>
                    </Card>
                  </div>
                )}
          </div>
        )

      case 3: // Template Selection
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-neutral-900 mb-4">
                Choose your template
              </h2>
              <p className="text-neutral-600">
                Select a professional template that matches your industry and style
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {templates.map(template => (
                <Card
                  key={template.id}
                  className="cursor-pointer text-center group"
                >
                  <div className="aspect-[3/4] bg-neutral-100 rounded-lg mb-4 overflow-hidden">
                    <div className="w-full h-full bg-gradient-to-br from-neutral-200 to-neutral-300 flex items-center justify-center">
                      <FileText size={48} className="text-neutral-400" />
                    </div>
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">
                    {template.name}
                  </h3>
                  <p className="text-neutral-600 text-sm mb-4">
                    {template.description}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Select Template
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )

      case 4: // Review
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-neutral-900 mb-4">
                Your resume is ready!
              </h2>
              <p className="text-neutral-600">
                Review your resume and make any final adjustments before downloading
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <div className="grid lg:grid-cols-3 gap-8">
                {/* Resume Preview */}
                <div className="lg:col-span-2">
                  <Card>
                    <div className="aspect-[8.5/11] bg-white border rounded-lg">
                      <div className="p-8 text-sm">
                        <div className="mb-6">
                          <h1 className="text-2xl font-bold text-neutral-900 mb-2">John Doe</h1>
                          <p className="text-blue-600 font-medium mb-2">Senior Software Engineer</p>
                          <p className="text-neutral-600">john.doe@email.com • (555) 123-4567 • LinkedIn</p>
                        </div>

                        <div className="mb-6">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 border-b border-neutral-200 pb-1">Professional Summary</h2>
                          <p className="text-neutral-700 leading-relaxed">
                            Results-driven Senior Software Engineer with 8+ years of experience building scalable web applications.
                            Led teams of 5+ engineers to deliver complex projects 20% ahead of schedule.
                            Expertise in React, Node.js, and cloud architectures.
                          </p>
                        </div>

                        <div className="mb-6">
                          <h2 className="text-lg font-semibold text-neutral-900 mb-3 border-b border-neutral-200 pb-1">Experience</h2>
                          <div className="space-y-4">
                            <div>
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h3 className="font-semibold text-neutral-900">Senior Software Engineer</h3>
                                  <p className="text-blue-600">TechCorp Inc.</p>
                                </div>
                                <span className="text-neutral-600">2020 - Present</span>
                              </div>
                              <ul className="list-disc list-inside text-neutral-700 space-y-1">
                                <li>Led development of microservices architecture, improving system performance by 40%</li>
                                <li>Mentored 3 junior developers, resulting in 100% team retention</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Actions Panel */}
                <div className="space-y-6">
                  <Card>
                    <h3 className="font-semibold text-neutral-900 mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <Button variant="primary" className="w-full">
                        <Download size={16} />
                        Download PDF
                      </Button>
                      <Button variant="outline" className="w-full">
                        <Eye size={16} />
                        Preview
                      </Button>
                      <Button variant="ghost" className="w-full">
                        <Save size={16} />
                        Save Draft
                      </Button>
                    </div>
                  </Card>

                  <Card>
                    <h3 className="font-semibold text-neutral-900 mb-4">ATS Score</h3>
                    <div className="text-center mb-4">
                      <div className="text-3xl font-bold text-green-500 mb-1">92%</div>
                      <div className="text-sm text-neutral-600">Excellent ATS compatibility</div>
                    </div>
                    <ProgressBar value={92} color="green" />
                    <Button variant="ghost" className="w-full mt-4 text-sm">
                      View Detailed Analysis
                    </Button>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <div className="bg-white border-b border-neutral-100 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => onNavigate('/dashboard')}
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Button>
            <div className="h-6 w-px bg-neutral-300"></div>
            <h1 className="text-lg font-semibold text-neutral-900">Resume Builder</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-neutral-600">
              Step
              {' '}
              {currentStep + 1}
              {' '}
              of
              {' '}
              {steps.length}
            </div>
            <Button variant="ghost" size="sm">
              <Save size={16} />
              Save Draft
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Stepper */}
      <div className="bg-white border-b border-neutral-100 px-6 py-6">
        <div className="max-w-6xl mx-auto">
          <Stepper
            steps={steps}
            currentStep={currentStep}
            completedSteps={completedSteps}
            orientation="horizontal"
            onStepClick={handleStepClick}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-12">
        <div className="max-w-6xl mx-auto">
          {renderStepContent()}
        </div>
      </div>

      {/* Navigation */}
      {!isGenerating && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-100 px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={handlePrevious}
              disabled={currentStep === 0}
            >
              <ArrowLeft size={16} />
              Previous
            </Button>

            <div className="flex items-center gap-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full ${
                    index === currentStep
                      ? 'bg-blue-500'
                      : completedSteps.includes(index)
                        ? 'bg-green-500'
                        : 'bg-neutral-300'
                  }`}
                />
              ))}
            </div>

            <Button
              variant="primary"
              onClick={currentStep === steps.length - 1 ? () => onNavigate('/dashboard') : handleNext}
            >
              {currentStep === steps.length - 1 ? 'Finish' : 'Continue'}
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* LinkedIn Import Modal */}
      <Modal
        isOpen={showLinkedInModal}
        onClose={() => setShowLinkedInModal(false)}
        title="Import from LinkedIn"
        size="md"
      >
        <div className="space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Linkedin className="text-blue-600" size={24} />
            </div>
            <h3 className="font-semibold text-neutral-900 mb-2">
              Connect your LinkedIn profile
            </h3>
            <p className="text-neutral-600 text-sm">
              We'll securely import your profile information to get you started faster
            </p>
          </div>

          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">What we'll import:</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>✓ Basic profile information</li>
              <li>✓ Work experience and education</li>
              <li>✓ Skills and endorsements</li>
              <li>✓ Summary and headline</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowLinkedInModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => {
                setShowLinkedInModal(false)
                handleNext()
              }}
            >
              Connect LinkedIn
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
