'use client'

import { useState } from 'react'
import {
  Copy,
  Download,
  Edit,
  FileText,
  MoreHorizontal,
  Plus,
  Target,
  TrendingUp,
  Clock,
} from 'lucide-react'
import React from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ATSScorePanel } from '@/components/common/ats-score-panel'
import { LinkedInImportModal } from '@/components/common/linkedin-import-modal'

function DashboardPage() {
  const router = useRouter()
  const [showLinkedInModal, setShowLinkedInModal] = useState(false)
  const stats = [
    {
      title: 'Total Resumes',
      value: '12',
      change: '+2 this month',
      icon: <FileText className="text-blue-500" size={24} />,
      color: 'blue',
    },
    {
      title: 'Avg. ATS Score',
      value: '84%',
      change: '+12% from last resume',
      icon: <Target className="text-green-500" size={24} />,
      color: 'green',
    },
    {
      title: 'Total Downloads',
      value: '47',
      change: '+8 this week',
      icon: <Download className="text-purple-500" size={24} />,
      color: 'purple',
    },
    {
      title: 'Success Rate',
      value: '73%',
      change: '+5% improvement',
      icon: <TrendingUp className="text-orange-500" size={24} />,
      color: 'orange',
    },
  ]

  const recentResumes = [
    {
      id: 1,
      name: 'Software Engineer - Google',
      template: 'Modern Professional',
      atsScore: 92,
      lastModified: '2 days ago',
      status: 'Published',
    },
    {
      id: 2,
      name: 'Product Manager - Startup',
      template: 'Creative Bold',
      atsScore: 78,
      lastModified: '1 week ago',
      status: 'Draft',
    },
    {
      id: 3,
      name: 'Data Scientist - Meta',
      template: 'Clean Minimal',
      atsScore: 85,
      lastModified: '2 weeks ago',
      status: 'Published',
    },
  ]

  const quickActions = [
    {
      title: 'Create New Resume',
      description: 'Start from scratch or use AI to generate content',
      icon: <Plus size={20} />,
      color: 'bg-primary/10 text-primary',
      action: () => router.push('/builder'),
    },
    {
      title: 'Import from LinkedIn',
      description: 'Import your LinkedIn profile to quickly build a resume',
      icon: <Download size={20} />,
      color: 'bg-green-500/10 text-green-400',
      action: () => setShowLinkedInModal(true),
    },
    {
      title: 'Check ATS Score',
      description: 'Analyze your resume for ATS compatibility',
      icon: <Target size={20} />,
      color: 'bg-accent/10 text-accent',
      action: () => router.push('/ats-score'),
    },
  ]

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Welcome back, Sara! 👋
            </h1>
            <p className="text-muted-foreground text-lg">
              Ready to create your next impressive resume?
            </p>
          </div>

          <div className="mt-6 lg:mt-0">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                variant="default"
                size="lg"
                onClick={() => router.push('/builder')}
                className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-lg hover:shadow-xl"
              >
                <Plus size={18} />
                Create New Resume
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <Card className="h-full hover:bg-card/70 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-lg bg-muted/50">
                      {stat.icon}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <CardTitle className="text-2xl font-bold">
                      {stat.value}
                    </CardTitle>
                    <CardDescription className="text-sm font-medium">
                      {stat.title}
                    </CardDescription>
                    <Badge variant="secondary" className="text-xs text-green-400 bg-green-500/10">
                      {stat.change}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickActions.map((action, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className="cursor-pointer h-full hover:bg-card/70 transition-all duration-300"
                  onClick={action.action}
                >
                  <CardContent className="p-6">
                    <div className={`inline-flex p-3 rounded-lg ${action.color} mb-4`}>
                      {action.icon}
                    </div>
                    <CardTitle className="mb-2">
                      {action.title}
                    </CardTitle>
                    <CardDescription className="text-sm">
                      {action.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Recent Resumes */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground">
              Recent Resumes
            </h2>
            <Button
              variant="ghost"
              onClick={() => router.push('/resumes')}
              className="text-primary hover:bg-primary/10"
            >
              View All
            </Button>
          </div>

          <div className="space-y-4">
            {recentResumes.map((resume, index) => (
              <motion.div
                key={resume.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 + index * 0.1 }}
                whileHover={{ scale: 1.01 }}
              >
                <Card className="hover:bg-card/70 transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-16 bg-muted/50 rounded-lg flex items-center justify-center">
                          <FileText size={20} className="text-muted-foreground" />
                        </div>

                        <div className="flex-1">
                          <CardTitle className="mb-1">
                            {resume.name}
                          </CardTitle>
                          <CardDescription className="flex items-center gap-4">
                            <span>{resume.template}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              Updated {resume.lastModified}
                            </span>
                          </CardDescription>
                        </div>
                      </div>

                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="text-sm font-medium text-muted-foreground mb-1">
                          ATS Score
                        </div>
                        <div className={`text-lg font-bold ${
                          resume.atsScore >= 80
                            ? 'text-green-400'
                            : resume.atsScore >= 60 ? 'text-yellow-400' : 'text-red-400'
                        }`}
                        >
                          {resume.atsScore}%
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={`text-xs ${
                            resume.status === 'Published'
                              ? 'bg-green-500/10 text-green-400'
                              : 'bg-yellow-500/10 text-yellow-400'
                          }`}
                        >
                          {resume.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <Edit size={16} />
                          </Button>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <Copy size={16} />
                          </Button>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <Download size={16} />
                          </Button>
                        </motion.div>
                        <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <MoreHorizontal size={16} />
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Floating Action Button */}
        <motion.div
          className="fixed bottom-8 right-8"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
        >
          <motion.div
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <Button
              size="lg"
              className="w-16 h-16 rounded-full bg-gradient-to-r from-primary to-accent shadow-2xl hover:shadow-primary/25 border-2 border-primary/20"
              onClick={() => router.push('/builder')}
            >
              <Plus className="w-8 h-8" />
            </Button>
          </motion.div>
        </motion.div>

        {/* ATS Score Panel */}
        <ATSScorePanel score={83} />

        {/* LinkedIn Import Modal */}
        <LinkedInImportModal
          isOpen={showLinkedInModal}
          onClose={() => setShowLinkedInModal(false)}
          onSuccess={() => {
            // Handle successful import
            console.log('LinkedIn import successful!')
          }}
        />
      </div>
    </div>
  )
}

export default DashboardPage
