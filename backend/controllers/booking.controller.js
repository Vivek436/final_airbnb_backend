import mongoose from "mongoose";
import Booking from "../model/booking.model.js";
import Listing from "../model/listing.model.js";
import { User } from "../model/user.model.js";

const ONE_DAY = 1000 * 60 * 60 * 24;

const createBooking = async (req, res) => {
  try {
    const guest = req.userId;
    const { listingId, checkIn, checkOut } = req.body;

    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid listing id" });
    }
    if (!checkIn || !checkOut) {
      return res.status(400).json({ message: "Check-in and check-out dates are required" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    if (listing.host.toString() === guest) {
      return res.status(400).json({ message: "You cannot book your own listing" });
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
      return res.status(400).json({ message: "Invalid dates" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
      return res.status(400).json({ message: "Check-in date cannot be in the past" });
    }

    const totalDays = Math.ceil((checkOutDate - checkInDate) / ONE_DAY);
    if (totalDays <= 0) {
      return res.status(400).json({ message: "Check-out must be after check-in" });
    }

    // Same dates par pehle se confirmed booking to nahi hai?
    const overlapping = await Booking.findOne({
      listing: listingId,
      status: "confirmed",
      checkIn: { $lt: checkOutDate },
      checkOut: { $gt: checkInDate },
    });
    if (overlapping) {
      return res.status(409).json({ message: "Listing is already booked for these dates" });
    }

    const totalPrice = totalDays * listing.rent;

    const booking = await Booking.create({
      listing: listingId,
      guest,
      host: listing.host,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      totalDays,
      totalPrice,
      status: "confirmed",
    });

    await Listing.findByIdAndUpdate(listingId, { isBooked: true });
    await User.findByIdAndUpdate(guest, { $push: { booking: booking._id } });

    const populatedBooking = await Booking.findById(booking._id)
      .populate("listing")
      .populate("guest", "name email")
      .populate("host", "name email");

    return res.status(201).json(populatedBooking);
  } catch (error) {
    return res.status(500).json({ message: `Create booking error: ${error.message}` });
  }
};

const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.userId })
      .populate("listing")
      .populate("host", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    return res.status(500).json({ message: `Get bookings error: ${error.message}` });
  }
};

const getHostBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ host: req.userId })
      .populate("listing")
      .populate("guest", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    return res.status(500).json({ message: `Get host bookings error: ${error.message}` });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid booking id" });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Guest aur host dono cancel kar sakte hain
    if (booking.guest.toString() !== userId && booking.host.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Booking is already cancelled" });
    }

    booking.status = "cancelled";
    await booking.save();

    // Listing ko "available" tabhi mark karo jab koi aur active booking na ho
    const otherActive = await Booking.exists({
      listing: booking.listing,
      status: "confirmed",
    });
    if (!otherActive) {
      await Listing.findByIdAndUpdate(booking.listing, { isBooked: false });
    }

    return res.status(200).json({ message: "Booking cancelled successfully" });
  } catch (error) {
    return res.status(500).json({ message: `Cancel booking error: ${error.message}` });
  }
};

export { createBooking, getMyBookings, getHostBookings, cancelBooking };
