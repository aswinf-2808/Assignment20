import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bodyParser from "body-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();

app.use(cors());
app.use(bodyParser.json());

mongoose.connect("mongodb://127.0.0.1:27017/jwtDB")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

const UserSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String
});

const User = mongoose.model("User", UserSchema);

app.get("/", (req, res) => {
    res.json({
        message: "JWT Authentication Server Running"
    });
});

app.post("/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            name,
            email,
            password: hashedPassword
        });

        await user.save();

        res.json({
            message: "User Registered Successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Registration Failed"
        });

    }

});

app.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {

            return res.status(400).json({
                message: "User Not Found"
            });

        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {

            return res.status(400).json({
                message: "Invalid Password"
            });

        }

        const token = jwt.sign(
            {
                id: user._id,
                email: user.email
            },
            "secretkey",
            {
                expiresIn: "1h"
            }
        );

        res.json({
            message: "Login Successful",
            token
        });

    } catch (error) {

        res.status(500).json({
            message: "Login Failed"
        });

    }

});

app.get("/users", async (req, res) => {

    try {

        const users = await User.find(
            {},
            {
                password: 0
            }
        );

        res.json(users);

    } catch (error) {

        res.status(500).json({
            message: "Error Fetching Users"
        });

    }

});

function verifyToken(req, res, next) {

    const token = req.headers["authorization"];

    if (!token) {

        return res.status(403).json({
            message: "No Token Provided"
        });

    }

    jwt.verify(token, "secretkey", (err, decoded) => {

        if (err) {

            return res.status(401).json({
                message: "Unauthorized"
            });

        }

        req.user = decoded;

        next();

    });

}

app.get("/profile", verifyToken, (req, res) => {

    res.json({
        message: "Protected Data Accessed",
        user: req.user
    });

});

app.listen(3000, () => {

    console.log("Server Running On Port 3000");

});