import { genToken, cookieOptions } from "../config/token.js";
import { User } from "../model/user.model.js";
import bcrypt from "bcryptjs";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

const sendUser = (res, status, user) => {
  const token = genToken(user._id);
  res.cookie("token", token, { ...cookieOptions(), maxAge: SEVEN_DAYS });
  const safeUser = user.toObject();
  delete safeUser.password;
  return res.status(status).json(safeUser);
};

const signUp = async (req, res) => {
  try {
    let { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    email = email.trim().toLowerCase();

    const existUser = await User.findOne({ email });
    if (existUser) {
      return res.status(409).json({ message: "User already exists" });
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email, password: hashPassword });
    return sendUser(res, 201, user);
  } catch (error) {
    return res.status(500).json({ message: `signup error ${error.message}` });
  }
};

const login = async (req, res) => {
  try {
    let { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    email = email.trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User does not exist" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Incorrect password" });
    }
    return sendUser(res, 200, user);
  } catch (error) {
    return res.status(500).json({ message: `login error ${error.message}` });
  }
};

const logOut = async (req, res) => {
  try {
    // clearCookie ko wahi options chahiye jo set karte waqt diye the
    res.clearCookie("token", cookieOptions());
    return res.status(200).json({ message: "Logout Successfully" });
  } catch (error) {
    return res.status(500).json({ message: `Logout error ${error.message}` });
  }
};

export { signUp, login, logOut };
