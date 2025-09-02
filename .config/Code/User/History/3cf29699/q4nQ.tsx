'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Target, ChevronUp, ChevronDown, Check, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { useKeyboardNavigation, useFocusTrap } from '@/hooks/use-keyboard-navigation'

interface ATSScorePanelProps {
  score?: number
  isExpanded?: boolean
  onToggle?: () => void
}

const atsChecks = [
  { id: 1, title: 'Contact Information', status: 'pass', description: 'Phone, email, and location are present' },
  { id: 2, title: 'Keywords Match', status: 'warning', description: '7/10 important keywords found' },
  { id: 3, title: 'Work Experience', status: 'pass', description: 'Clear job titles and dates' },
  { id: 4, title: 'Skills Section', status: 'fail', description: 'Missing technical skills section' },
  { id: 5, title: 'Education', status: 'pass', description: 'Degree and institution listed' },
  { id: 6, title: 'File Format', status: 'pass', description: 'PDF format is ATS-friendly' },
]

export function ATSScorePanel({ score = 85, isExpanded = false, onToggle }: ATSScorePanelProps) {
  const [expanded, setExpanded] = useState(isExpanded)
  const panelRef = useRef<HTMLDivElement>(null)

  const handleToggle = () => {
    setExpanded(!expanded)
    onToggle?.()
  }

  // Keyboard navigation
  useKeyboardNavigation({
    onEscape: () => setExpanded(false),
    onEnter: handleToggle,
    enabled: true
  })

  // Focus trap when expanded
  useFocusTrap(panelRef, expanded)

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-400'
    if (score >= 70) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getScoreGradient = (score: number) => {
    if (score >= 85) return 'from-green-500 to-green-600'
    if (score >= 70) return 'from-yellow-500 to-yellow-600'
    return 'from-red-500 to-red-600'
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <Check className="w-4 h-4 text-green-400" />
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-yellow-400" />
      case 'fail':
        return <X className="w-4 h-4 text-red-400" />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return 'text-green-400'
      case 'warning':
        return 'text-yellow-400'
      case 'fail':
        return 'text-red-400'
      default:
        return 'text-muted-foreground'
    }
  }

  return (
    <motion.div
      className="fixed bottom-4 right-4 z-50"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <Card ref={panelRef} className="w-80 bg-card/95 backdrop-blur-xl border-border shadow-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-sm">ATS Score</CardTitle>
                <div className={`text-2xl font-bold ${getScoreColor(score)}`}>
                  {score}%
                </div>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggle}
              className="text-muted-foreground hover:text-foreground"
            >
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </Button>
          </div>

          <div className="space-y-2">
            <Progress value={score} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {score >= 85 ? 'Excellent! Your resume is ATS-optimized' :
               score >= 70 ? 'Good, but could be improved' :
               'Needs improvement for ATS compatibility'}
            </p>
          </div>
        </CardHeader>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <CardContent className="pt-0 space-y-3">
                <div className="text-sm font-medium text-foreground mb-3">
                  ATS Compatibility Checks
                </div>

                {atsChecks.map((check, index) => (
                  <motion.div
                    key={check.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="mt-0.5">
                      {getStatusIcon(check.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-foreground">
                          {check.title}
                        </span>
                        <Badge
                          variant="secondary"
                          className={`text-xs ${getStatusColor(check.status)}`}
                        >
                          {check.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {check.description}
                      </p>
                    </div>
                  </motion.div>
                ))}

                <div className="pt-3 border-t border-border">
                  <Button
                    className="w-full"
                    size="sm"
                    variant={score >= 85 ? "outline" : "default"}
                  >
                    {score >= 85 ? 'View Detailed Report' : 'Fix Issues Now'}
                  </Button>
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}
