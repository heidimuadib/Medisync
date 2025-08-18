import React, { useState } from 'react';
import { View } from 'react-native';
import { TextInput, Button, Text } from 'react-native-paper';
import { useAuth } from '../hooks/useAuth';

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    // In a real app, you'd call your API here
    login({ email }); // Mock login
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 16 }}>
      <TextInput label="Email" value={email} onChangeText={setEmail} />
      <TextInput label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button mode="contained" onPress={handleLogin} style={{ marginTop: 16 }}>
        Login
      </Button>
      <Button onPress={() => navigation.navigate('Register')} style={{ marginTop: 16 }}>
        Go to Register
      </Button>
    </View>
  );
};

export default LoginScreen;
