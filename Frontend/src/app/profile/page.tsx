'use client';

import { useState, useEffect, useRef } from 'react';
import Header from '../../components/Header';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Camera, Loader2, User as UserIcon, Check, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { toast } from 'sonner';

export default function ProfilePage() {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [username, setUsername] = useState<string>('');
  const [isUpdatingUsername, setIsUpdatingUsername] = useState(false);
  const [usernameUpdated, setUsernameUpdated] = useState(false);
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth');
    }
  }, [isAuthenticated, router]);

  // Load profile picture and username from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('profilePicture');
      if (stored) {
        setProfilePicture(stored);
      }
      const storedUsername = localStorage.getItem('username');
      if (storedUsername) {
        setUsername(storedUsername);
      } else if (user?.email) {
        // Use email prefix as default username
        const defaultUsername = user.email.split('@')[0];
        setUsername(defaultUsername);
      }
    }
  }, [user]);

  const handlePictureClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setIsUploading(true);

    try {
      // Convert image to base64 for storage
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setProfilePicture(base64String);
        // Save to localStorage
        localStorage.setItem('profilePicture', base64String);
        toast.success('Profile picture updated successfully!');
        setIsUploading(false);
      };
      reader.onerror = () => {
        toast.error('Failed to read image file');
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      toast.error('Failed to upload profile picture');
      setIsUploading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }

    if (currentPassword === newPassword) {
      toast.error('New password must be different from current password');
      return;
    }

    setIsChangingPassword(true);
    setPasswordChanged(false);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser || !user?.email) {
        toast.error('User not authenticated');
        return;
      }

      // Re-authenticate user with current password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);

      // Update password
      await updatePassword(currentUser, newPassword);

      setPasswordChanged(true);
      toast.success('Password changed successfully!');
      
      // Clear form
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Reset success message after 3 seconds
      setTimeout(() => {
        setPasswordChanged(false);
      }, 3000);
    } catch (error) {
      console.error('Error changing password:', error);
      let errorMessage = 'Failed to change password';
      
      if (error instanceof Error) {
        // Handle specific Firebase errors
        if (error.message.includes('auth/wrong-password') || error.message.includes('auth/invalid-credential')) {
          errorMessage = 'Current password is incorrect';
        } else if (error.message.includes('auth/weak-password')) {
          errorMessage = 'New password is too weak';
        } else if (error.message.includes('auth/requires-recent-login')) {
          errorMessage = 'Please log out and log back in before changing your password';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleUsernameUpdate = async () => {
    if (!username.trim()) {
      toast.error('Username cannot be empty');
      return;
    }

    if (username.length < 3) {
      toast.error('Username must be at least 3 characters');
      return;
    }

    if (username.length > 20) {
      toast.error('Username must be less than 20 characters');
      return;
    }

    setIsUpdatingUsername(true);
    setUsernameUpdated(false);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        toast.error('User not authenticated');
        return;
      }

      // Update Firebase displayName
      await updateProfile(currentUser, {
        displayName: username.trim()
      });

      // Save to localStorage
      localStorage.setItem('username', username.trim());
      setUsernameUpdated(true);
      toast.success('Username updated successfully!');
      
      // Dispatch custom event to notify Header component
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('usernameUpdated', { 
          detail: { username: username.trim() } 
        }));
      }
      
      // Reset success message after 3 seconds
      setTimeout(() => {
        setUsernameUpdated(false);
      }, 3000);
    } catch (error) {
      console.error('Error updating username:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update username';
      toast.error(errorMessage);
    } finally {
      setIsUpdatingUsername(false);
    }
  };

  const getInitials = (email: string | null) => {
    if (!email) return 'U';
    return email.substring(0, 2).toUpperCase();
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl mb-2" style={{ color: 'var(--foreground)' }}>Profile Settings</h1>
          <p style={{ color: 'var(--muted-foreground)' }}>Manage your account settings and preferences</p>
        </div>

        <div className="space-y-6">
          {/* Profile Picture Section */}
          <Card 
            className="p-6" 
            style={{ 
              background: 'var(--card)', 
              borderColor: 'var(--border)'
            }}
          >
            <h2 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Profile Picture</h2>
            <div className="flex items-center gap-6">
              <div className="relative">
                <Avatar className="w-24 h-24">
                  {profilePicture ? (
                    <AvatarImage src={profilePicture} alt="Profile" />
                  ) : null}
                  <AvatarFallback 
                    className="text-2xl"
                    style={{ 
                      background: 'linear-gradient(135deg, #6c7cff, #22d3ee)',
                      color: 'white'
                    }}
                  >
                    {getInitials(user?.email || null)}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={handlePictureClick}
                  disabled={isUploading}
                  className="absolute bottom-0 right-0 p-2 rounded-full border-2"
                  style={{
                    background: 'var(--card)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                    cursor: isUploading ? 'not-allowed' : 'pointer'
                  }}
                  title="Change profile picture"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              <div className="flex-1">
                <p className="text-sm mb-2" style={{ color: 'var(--muted-foreground)' }}>
                  Upload a new profile picture. JPG, PNG or GIF. Max size 5MB.
                </p>
                <Button
                  variant="outline"
                  onClick={handlePictureClick}
                  disabled={isUploading}
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)'
                  }}
                >
                  {isUploading ? 'Uploading...' : 'Change Picture'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Account Information */}
          <Card 
            className="p-6" 
            style={{ 
              background: 'var(--card)', 
              borderColor: 'var(--border)'
            }}
          >
            <h2 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Account Information</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="username" style={{ color: 'var(--muted-foreground)' }}>Username</Label>
                <div className="flex gap-2">
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    style={{
                      background: 'var(--input-background)',
                      borderColor: 'var(--border)',
                      color: 'var(--foreground)'
                    }}
                    maxLength={20}
                  />
                  <Button
                    onClick={handleUsernameUpdate}
                    disabled={isUpdatingUsername || !username.trim()}
                    style={{
                      background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                      color: 'white'
                    }}
                  >
                    {isUpdatingUsername ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : usernameUpdated ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                  {usernameUpdated ? 'Username updated!' : '3-20 characters'}
                </p>
              </div>
              <div>
                <Label htmlFor="email" style={{ color: 'var(--muted-foreground)' }}>Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  style={{
                    background: 'var(--input-background)',
                    borderColor: 'var(--border)',
                    color: 'var(--muted-foreground)'
                  }}
                />
                <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                  Email cannot be changed
                </p>
              </div>
            </div>
          </Card>

          {/* Password Section */}
          <Card 
            className="p-6" 
            style={{ 
              background: 'var(--card)', 
              borderColor: 'var(--border)'
            }}
          >
            <h2 className="text-xl mb-4" style={{ color: 'var(--foreground)' }}>Change Password</h2>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              {passwordChanged ? (
                <div className="p-4 rounded-lg" style={{ 
                  background: 'rgba(34, 211, 238, 0.1)', 
                  border: '1px solid rgba(34, 211, 238, 0.2)',
                  color: '#22d3ee'
                }}>
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5" />
                    <div>
                      <p className="font-medium">Password changed successfully!</p>
                      <p className="text-sm opacity-80">Your password has been updated.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <Label htmlFor="currentPassword" style={{ color: 'var(--muted-foreground)' }}>Current Password</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter your current password"
                      required
                      style={{
                        background: 'var(--input-background)',
                        borderColor: 'var(--border)',
                        color: 'var(--foreground)'
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="newPassword" style={{ color: 'var(--muted-foreground)' }}>New Password</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter your new password"
                      required
                      minLength={6}
                      style={{
                        background: 'var(--input-background)',
                        borderColor: 'var(--border)',
                        color: 'var(--foreground)'
                      }}
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                      Must be at least 6 characters
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword" style={{ color: 'var(--muted-foreground)' }}>Confirm New Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your new password"
                      required
                      minLength={6}
                      style={{
                        background: 'var(--input-background)',
                        borderColor: 'var(--border)',
                        color: 'var(--foreground)'
                      }}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isChangingPassword}
                    style={{
                      background: 'linear-gradient(90deg, #6c7cff, #22d3ee)',
                      color: 'white'
                    }}
                  >
                    {isChangingPassword ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Changing password...
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 mr-2" />
                        Change Password
                      </>
                    )}
                  </Button>
                </>
              )}
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

