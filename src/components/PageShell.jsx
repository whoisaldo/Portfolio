// src/components/PageShell.jsx: lazy portfolio chrome and routes.
//
// Loaded only once the title screen and opening half of the full intro have
// handed off (or immediately on short/off/hash/skip/console routes), keeping
// framer-motion, Home, Footer, projects data, and Console out of initial boot.
import React from "react";
import { Routes, Route } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Navbar from "./Navbar";
import Footer from "../sections/Footer";
import Console from "./Console";
import ViewModes from "./ViewModes";
import Home from "../routes/Home";
import { PLAYGROUND } from "../data/site";
import "./hand.css";

export default function PageShell() {
  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      {/* Backtick anywhere, the button in the header, or /console. */}
      <Console />
      {/* Look (H) and Cinema (C): the page put away, the city on its own. */}
      <ViewModes />
      <Routes>
        <Route path={PLAYGROUND} element={<Home />} />
        {/* Anything else is a mistyped URL. On a site with six sections the
            home page is a better answer than a 404 screen. */}
        <Route path="*" element={<Home />} />
      </Routes>
      <Footer />
    </MotionConfig>
  );
}
