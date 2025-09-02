'use client'

import {
  AlertCircle,
  CheckCircle,
  FileText,
  Target,
  TrendingUp,
  Upload,
  XCircle,
  Zap,
} from 'lucide-react'
import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'

interface ATSScorePageProps {
  onNavigate: (path: string) => void
}

export const ATSScorePage: React.FC<ATSScorePageProps> = ({ onNavigate }) => {
  const [hasAnalysis, setHasAnalysis] = useState(true) // Set to true to show results

  const analysisData = {
    overallScore: 84,
    categories: [
      {
        name: 'Keywords & Skills',
        score: 92,
        status: 'excellent',
        icon: <Target size={20} />,
        details: 'Your resume includes 89% of relevant keywords for your target role',
      },
      {
        name: 'Formatting & Structure',
        score: 88,
        status: 'good',
        icon: <FileText size={20} />,
        details: 'Clean formatting with minor improvements needed for headers',
      },
      {
        name: 'Content Quality',
        score: 76,
        status: 'needs-improvement',
        icon: <TrendingUp size={20} />,
        details: 'Add more quantified achievements and action verbs',
      },
      {
        name: 'ATS Compatibility',
        score: 81,
        status: 'good',
        icon: <CheckCircle size={20} />,
        details: 'Resume structure is compatible with most ATS systems',
      },
    ],
    suggestions: [
      {
        priority: 'high',
        category: 'Keywords',
        issue: 'Missing key skills: "Machine Learning", "Python", "AWS"',
        solution: 'Add these skills to your skills section and incorporate them naturally in your experience descriptions',
        impact: '+12 ATS Score',
      },
      {
        priority: 'medium',
        category: 'Content',
        issue: 'Only 3 out of 8 bullet points include quantified achievements',
        solution: 'Add specific numbers, percentages, or metrics to demonstrate your impact',
        impact: '+8 ATS Score',
      },
      {
        priority: 'medium',
        category: 'Formatting',
        issue: 'Inconsistent date formatting',
        solution: 'Use consistent date format throughout (e.g., "Jan 2020 - Dec 2022")',
        impact: '+4 ATS Score',
      },
      {
        priority: 'low',
        category: 'Structure',
        issue: 'Contact information could be more prominent',
        solution: 'Move contact details to the top of your resume in a clear header',
        impact: '+2 ATS Score',
      },
    ],
  }

  const getScoreColor = (score: number) => {
    if (score >= 80)
      return 'text-green-500'
    if (score >= 60)
      return 'text-yellow-500'
    return 'text-red-500'
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent':
        return <CheckCircle className="text-green-500" size={16} />
      case 'good':
        return <CheckCircle className="text-blue-500" size={16} />
      case 'needs-improvement':
        return <AlertCircle className="text-yellow-500" size={16} />
      case 'poor':
        return <XCircle className="text-red-500" size={16} />
      default:
        return <AlertCircle className="text-neutral-500" size={16} />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-200'
      case 'medium':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200'
      case 'low':
        return 'bg-blue-50 text-blue-700 border-blue-200'
      default:
        return 'bg-neutral-50 text-neutral-700 border-neutral-200'
    }
  }

  if (!hasAnalysis) {
    return (
      <div className="p-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-neutral-900 mb-4">
            ATS Score Analysis
          </h1>
          <p className="text-neutral-600 text-lg mb-8">
            Upload your resume to get detailed ATS compatibility analysis and optimization suggestions
          </p>
        </div>

        <div className="max-w-lg mx-auto">
          <Card>
            <div className="text-center p-8">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Upload className="text-blue-600" size={32} />
              </div>

              <h3 className="text-xl font-semibold text-neutral-900 mb-4">
                Upload Your Resume
              </h3>

              <div className="border-2 border-dashed border-neutral-300 rounded-lg p-8 mb-6">
                <div className="space-y-2">
                  <p className="text-neutral-600">
                    Drag and drop your resume here, or click to browse
                  </p>
                  <p className="text-sm text-neutral-500">
                    Supports PDF, DOC, and DOCX files up to 10MB
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1">
                  Browse Files
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => setHasAnalysis(true)}
                >
                  Analyze Resume
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">
            ATS Score Analysis
          </h1>
          <p className="text-neutral-600 text-lg">
            Your resume has been analyzed for ATS compatibility
          </p>
        </div>

        <div className="mt-6 lg:mt-0 flex gap-3">
          <Button variant="outline" onClick={() => setHasAnalysis(false)}>
            <Upload size={16} />
            Upload New Resume
          </Button>
          <Button variant="primary" onClick={() => onNavigate('/builder')}>
            <Zap size={16} />
            Optimize with AI
          </Button>
        </div>
      </div>

      {/* Overall Score */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <Card className="text-center">
            <h2 className="text-lg font-semibold text-neutral-900 mb-6">
              Overall ATS Score
            </h2>

            <div className="relative w-40 h-40 mx-auto mb-6">
              <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                <div className="text-center">
                  <div className={`text-4xl font-bold ${getScoreColor(analysisData.overallScore)}`}>
                    {analysisData.overallScore}
                  </div>
                  <div className="text-sm text-neutral-600">ATS Score</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm text-neutral-600">
                Score Breakdown
              </div>
              <div className="space-y-2">
                {analysisData.categories.map((category, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-700">{category.name}</span>
                    <span className={`font-medium ${getScoreColor(category.score)}`}>
                      {category.score}
                      %
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <h2 className="text-lg font-semibold text-neutral-900 mb-6">
              Detailed Analysis
            </h2>

            <div className="space-y-6">
              {analysisData.categories.map((category, index) => (
                <div key={index} className="border-b border-neutral-100 pb-6 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="text-neutral-600">{category.icon}</div>
                      <h3 className="font-medium text-neutral-900">
                        {category.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(category.status)}
                      <span className={`font-semibold ${getScoreColor(category.score)}`}>
                        {category.score}
                        %
                      </span>
                    </div>
                  </div>

                  <ProgressBar
                    value={category.score}
                    color={category.score >= 80 ? 'green' : category.score >= 60 ? 'yellow' : 'red'}
                    className="mb-2"
                  />

                  <p className="text-sm text-neutral-600">
                    {category.details}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Improvement Suggestions */}
      <div>
        <h2 className="text-xl font-semibold text-neutral-900 mb-6">
          Improvement Suggestions
        </h2>

        <div className="space-y-4">
          {analysisData.suggestions.map((suggestion, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <div className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(suggestion.priority)}`}>
                  {suggestion.priority.toUpperCase()}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-neutral-900">
                      {suggestion.category}
                    </h3>
                    <span className="text-sm font-medium text-green-600">
                      {suggestion.impact}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-sm text-neutral-700">
                      <span className="font-medium">Issue:</span>
                      {' '}
                      {suggestion.issue}
                    </div>
                    <div className="text-sm text-neutral-700">
                      <span className="font-medium">Solution:</span>
                      {' '}
                      {suggestion.solution}
                    </div>
                  </div>
                </div>

                <Button variant="ghost" size="sm">
                  Fix Now
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Action Items */}
      <Card className="bg-blue-50 border-blue-200">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Zap className="text-blue-600" size={20} />
          </div>

          <div className="flex-1">
            <h3 className="font-semibold text-blue-900 mb-1">
              Ready to optimize your resume?
            </h3>
            <p className="text-blue-700 text-sm">
              Our AI can automatically implement these improvements to boost your ATS score by up to 26 points
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => onNavigate('/builder')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Optimize Now
          </Button>
        </div>
      </Card>
    </div>
  )
}
