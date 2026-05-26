const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
app.use(express.json()); 
app.use(cors()); 

// ==========================================
// 1. MONGODB ATLAS CONNECTION
// ==========================================
const MONGO_URI = "mongodb://adminhostcyanx_db_user:f68KGSR7YvxYhU02@ac-fa8wfwr-shard-00-00.rspb5i0.mongodb.net:27017,ac-fa8wfwr-shard-00-01.rspb5i0.mongodb.net:27017,ac-fa8wfwr-shard-00-02.rspb5i0.mongodb.net:27017/BengaluruCityDB?ssl=true&replicaSet=atlas-xr7k4w-shard-0&authSource=admin&appName=bangalorecluster";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB Atlas!"))
  .catch(err => console.error("❌ MongoDB Connection Error:", err));

// ==========================================
// 2. CREATE THE DATABASE SCHEMA (Updated with Email & Phone)
// ==========================================
const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true }, // <-- Added Email
  phone: { type: String, required: true },               // <-- Added Phone
  dob: { type: String, required: true },
  pinCode: { type: String, required: true },
  address: { type: String, required: true },
  password: { type: String, required: true }
});

const User = mongoose.model('User', userSchema);

// ==========================================
// 3. SIGNUP ROUTE
// ==========================================
app.post('/api/signup', async (req, res) => {
  try {
    const { firstName, lastName, username, email, phone, dob, pinCode, address, password } = req.body;

    // Check if username OR email already exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ message: "Username or Email already taken!" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      firstName, lastName, username, email, phone, dob, pinCode, address, password: hashedPassword
    });
    
    await newUser.save();
    res.status(201).json({ message: "Account created successfully!" });

  } catch (error) {
    res.status(500).json({ message: "Server error during signup.", error });
  }
});

// ==========================================
// 4. LOGIN ROUTE (Updated to require Email)
// ==========================================
app.post('/api/login', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Find the user by BOTH username and email
    const user = await User.findOne({ username, email });
    if (!user) {
      return res.status(400).json({ message: "Invalid username, email, or password!" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid username, email, or password!" });
    }

    res.status(200).json({ message: "Login successful!" });

  } catch (error) {
    res.status(500).json({ message: "Server error during login.", error });
  }
});

// ==========================================
// 5. GET PROFILE ROUTE
// ==========================================
app.get('/api/profile/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.status(200).json({
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      email: user.email,     // <-- Sending back Email
      phone: user.phone,     // <-- Sending back Phone
      dob: user.dob,
      pinCode: user.pinCode,
      address: user.address
    });
    
  } catch (error) {
    res.status(500).json({ message: "Server error fetching profile.", error });
  }
});

// ==========================================
// 6. START THE SERVER
// ==========================================
/*const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});*/

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});