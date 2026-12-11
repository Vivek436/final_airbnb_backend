import fs from "fs";
import mongoose from "mongoose";
import uploadCloudinary from "../config/cloudinary.js";
import Listing from "../model/listing.model.js";
import { User } from "../model/user.model.js";

const cleanupFiles = async (files) => {
  // Agar beech me error aaye to bachi hui local files delete kar do
  Object.values(files || {})
    .flat()
    .forEach((f) => {
      if (f?.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
    });
};

const addListing = async (req, res) => {
  try {
    const host = req.userId;
    const { title, discription, rent, city, landmark, category } = req.body;

    if (!title || !discription || !rent || !city || !landmark || !category) {
      await cleanupFiles(req.files);
      return res.status(400).json({ message: "All fields are required" });
    }
    if (Number.isNaN(Number(rent)) || Number(rent) <= 0) {
      await cleanupFiles(req.files);
      return res.status(400).json({ message: "Rent must be a positive number" });
    }
    if (!req.files?.image1 || !req.files?.image2 || !req.files?.image3) {
      await cleanupFiles(req.files);
      return res.status(400).json({ message: "All 3 images are required" });
    }

    const image1 = await uploadCloudinary(req.files.image1[0].path);
    const image2 = await uploadCloudinary(req.files.image2[0].path);
    const image3 = await uploadCloudinary(req.files.image3[0].path);

    const listing = await Listing.create({
      title,
      discription,
      rent: Number(rent),
      city,
      landMark: landmark,
      category,
      image1,
      image2,
      image3,
      host,
    });

    await User.findByIdAndUpdate(host, { $push: { listing: listing._id } });

    return res.status(201).json(listing);
  } catch (error) {
    await cleanupFiles(req.files);
    return res.status(500).json({ message: `AddListing error ${error.message}` });
  }
};

const getListing = async (req, res) => {
  try {
    const listing = await Listing.find().sort({ createdAt: -1 });
    return res.status(200).json(listing);
  } catch (error) {
    return res.status(500).json({ message: `getListing error ${error.message}` });
  }
};

const updateListing = async (req, res) => {
  try {
    const { id } = req.params;
    const host = req.userId;
    const { title, discription, rent, city, landmark, category } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      await cleanupFiles(req.files);
      return res.status(400).json({ message: "Invalid listing id" });
    }

    const listing = await Listing.findById(id);
    if (!listing) {
      await cleanupFiles(req.files);
      return res.status(404).json({ message: "Listing not found" });
    }
    if (listing.host.toString() !== host) {
      await cleanupFiles(req.files);
      return res.status(403).json({ message: "Not authorized to update this listing" });
    }

    // Sirf wahi fields update karo jo bheji gayi hain (undefined se data na mite)
    const updateData = {};
    if (title) updateData.title = title;
    if (discription) updateData.discription = discription;
    if (rent !== undefined && rent !== "") {
      if (Number.isNaN(Number(rent)) || Number(rent) <= 0) {
        await cleanupFiles(req.files);
        return res.status(400).json({ message: "Rent must be a positive number" });
      }
      updateData.rent = Number(rent);
    }
    if (city) updateData.city = city;
    if (landmark) updateData.landMark = landmark;
    if (category) updateData.category = category;

    if (req.files?.image1) {
      updateData.image1 = await uploadCloudinary(req.files.image1[0].path);
    }
    if (req.files?.image2) {
      updateData.image2 = await uploadCloudinary(req.files.image2[0].path);
    }
    if (req.files?.image3) {
      updateData.image3 = await uploadCloudinary(req.files.image3[0].path);
    }

    const updatedListing = await Listing.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    return res.status(200).json(updatedListing);
  } catch (error) {
    await cleanupFiles(req.files);
    return res.status(500).json({ message: `UpdateListing error ${error.message}` });
  }
};

const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;
    const host = req.userId;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid listing id" });
    }

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }
    if (listing.host.toString() !== host) {
      return res.status(403).json({ message: "Not authorized to delete this listing" });
    }

    await Listing.findByIdAndDelete(id);
    await User.findByIdAndUpdate(host, { $pull: { listing: id } });

    return res.status(200).json({ message: "Listing deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: `DeleteListing error ${error.message}` });
  }
};

export { addListing, getListing, updateListing, deleteListing };
