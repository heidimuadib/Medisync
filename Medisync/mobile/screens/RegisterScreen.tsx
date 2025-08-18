import React, { useState } from 'react';
import { View } from 'react-native';
import { TextInput, Button } from 'react-native-paper';

const RegisterScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleRegister = () => {
    // In a real app, you'd call your API here
    navigation.navigate('Login');
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 16 }}>
      <TextInput label="Email" value={email} onChangeText={setEmail} />
      <TextInput label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button mode="contained" onPress={handleRegister} style={{ marginTop: 16 }}>
        Register
      </Button>
      <Button onPress={() => navigation.navigate('Login')} style={{ marginTop: 16 }}>
        Go to Login
      </Button>
    </View>
  );
};

export default RegisterScreen;
