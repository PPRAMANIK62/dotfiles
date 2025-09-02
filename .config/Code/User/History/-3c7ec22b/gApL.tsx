'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, CreditCard, Bell, Shield, Save, Upload, Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    marketing: true,
    updates: true
  })

  const [profile, setProfile] = useState({
    name: 'Sara Johnson',
    email: 'sara.johnson@email.com',
    bio: 'Senior Software Engineer passionate about building great products.',
    location: 'San Francisco, CA',
    website: 'https://sarajohnson.dev'
  })

  const handleProfileChange = (field: string, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings and preferences
          </p>
        </motion.div>

        {/* Two-column layout */}
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Side Navigation */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-1"
          >
            <Tabs value={activeTab} onValueChange={setActiveTab} orientation="vertical">
              <TabsList className="grid w-full grid-rows-4 h-auto bg-card/50 backdrop-blur-xl">
                <TabsTrigger value="profile" className="flex items-center gap-2 justify-start p-3">
                  <User className="w-4 h-4" />
                  Profile
                </TabsTrigger>
                <TabsTrigger value="billing" className="flex items-center gap-2 justify-start p-3">
                  <CreditCard className="w-4 h-4" />
                  Billing
                </TabsTrigger>
                <TabsTrigger value="notifications" className="flex items-center gap-2 justify-start p-3">
                  <Bell className="w-4 h-4" />
                  Notifications
                </TabsTrigger>
                <TabsTrigger value="security" className="flex items-center gap-2 justify-start p-3">
                  <Shield className="w-4 h-4" />
                  Security
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </motion.div>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-3"
          >
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              {/* Profile Tab */}
              <TabsContent value="profile" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>
                      Update your personal information and profile settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Avatar Section */}
                    <div className="flex items-center gap-6">
                      <div className="relative">
                        <Avatar className="w-20 h-20">
                          <AvatarImage src="/api/placeholder/80/80" />
                          <AvatarFallback className="text-lg">SJ</AvatarFallback>
                        </Avatar>
                        <Button
                          size="icon"
                          variant="outline"
                          className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full"
                        >
                          <Camera className="w-4 h-4" />
                        </Button>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">Profile Photo</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          Upload a new profile photo
                        </p>
                        <Button variant="outline" size="sm">
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Photo
                        </Button>
                      </div>
                    </div>

                    {/* Form Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Full Name</label>
                        <Input
                          value={profile.name}
                          onChange={(e) => handleProfileChange('name', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Email</label>
                        <Input
                          type="email"
                          value={profile.email}
                          onChange={(e) => handleProfileChange('email', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Location</label>
                        <Input
                          value={profile.location}
                          onChange={(e) => handleProfileChange('location', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Website</label>
                        <Input
                          value={profile.website}
                          onChange={(e) => handleProfileChange('website', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground">Bio</label>
                      <Textarea
                        value={profile.bio}
                        onChange={(e) => handleProfileChange('bio', e.target.value)}
                        placeholder="Tell us about yourself..."
                        className="min-h-24"
                      />
                    </div>

                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button className="w-full md:w-auto">
                        <Save className="w-4 h-4 mr-2" />
                        Save Changes
                      </Button>
                    </motion.div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Billing Tab */}
              <TabsContent value="billing" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Billing & Subscription</CardTitle>
                    <CardDescription>
                      Manage your subscription and billing information
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Current Plan */}
                    <div className="p-6 border-2 border-primary/20 rounded-lg bg-primary/5">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-foreground">Pro Plan</h3>
                          <p className="text-sm text-muted-foreground">
                            Unlimited resumes, AI optimization, premium templates
                          </p>
                        </div>
                        <Badge variant="secondary" className="bg-primary/10 text-primary">
                          Current Plan
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold text-foreground">$19/month</span>
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Button
                            variant="outline"
                            className="border-primary/30 text-primary hover:bg-primary/10"
                          >
                            Manage Subscription
                          </Button>
                        </motion.div>
                      </div>
                    </div>

                    {/* Upgrade Option */}
                    <div className="p-6 border rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-foreground">Enterprise Plan</h3>
                          <p className="text-sm text-muted-foreground">
                            Team collaboration, advanced analytics, priority support
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold text-foreground">$49/month</span>
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          animate={{
                            boxShadow: [
                              "0 0 20px rgba(122, 162, 247, 0.3)",
                              "0 0 40px rgba(122, 162, 247, 0.5)",
                              "0 0 20px rgba(122, 162, 247, 0.3)"
                            ]
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          <Button className="bg-gradient-to-r from-primary to-accent">
                            Upgrade Now
                          </Button>
                        </motion.div>
                      </div>
                    </div>

                    {/* Billing History */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-4">Billing History</h3>
                      <div className="space-y-3">
                        {[
                          { date: 'Dec 1, 2024', amount: '$19.00', status: 'Paid' },
                          { date: 'Nov 1, 2024', amount: '$19.00', status: 'Paid' },
                          { date: 'Oct 1, 2024', amount: '$19.00', status: 'Paid' },
                        ].map((invoice, index) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <p className="font-medium text-foreground">{invoice.date}</p>
                              <p className="text-sm text-muted-foreground">Pro Plan</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-foreground">{invoice.amount}</p>
                              <Badge variant="secondary" className="bg-green-500/10 text-green-400">
                                {invoice.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Notifications Tab */}
              <TabsContent value="notifications" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Notification Preferences</CardTitle>
                    <CardDescription>
                      Choose what notifications you want to receive
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {[
                      {
                        key: 'email',
                        title: 'Email Notifications',
                        description: 'Receive notifications via email',
                        value: notifications.email
                      },
                      {
                        key: 'push',
                        title: 'Push Notifications',
                        description: 'Receive push notifications in your browser',
                        value: notifications.push
                      },
                      {
                        key: 'marketing',
                        title: 'Marketing Updates',
                        description: 'Receive updates about new features and tips',
                        value: notifications.marketing
                      },
                      {
                        key: 'updates',
                        title: 'Product Updates',
                        description: 'Get notified about important product changes',
                        value: notifications.updates
                      }
                    ].map((notification) => (
                      <motion.div
                        key={notification.key}
                        className="flex items-center justify-between p-4 border rounded-lg"
                        whileHover={{ scale: 1.01 }}
                      >
                        <div>
                          <h4 className="font-medium text-foreground">{notification.title}</h4>
                          <p className="text-sm text-muted-foreground">{notification.description}</p>
                        </div>
                        <motion.div
                          whileTap={{ scale: 0.95 }}
                        >
                          <Switch
                            checked={notification.value}
                            onCheckedChange={(value) => handleNotificationChange(notification.key, value)}
                          />
                        </motion.div>
                      </motion.div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Security Tab */}
              <TabsContent value="security" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                    <CardDescription>
                      Manage your account security and privacy
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Current Password</label>
                        <Input type="password" placeholder="Enter current password" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">New Password</label>
                        <Input type="password" placeholder="Enter new password" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Confirm Password</label>
                        <Input type="password" placeholder="Confirm new password" />
                      </div>
                    </div>

                    <Button variant="outline" className="w-full md:w-auto">
                      Update Password
                    </Button>

                    <div className="pt-6 border-t">
                      <h4 className="font-medium text-foreground mb-4">Two-Factor Authentication</h4>
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium text-foreground">Enable 2FA</p>
                          <p className="text-sm text-muted-foreground">
                            Add an extra layer of security to your account
                          </p>
                        </div>
                        <Button variant="outline">
                          Enable
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
