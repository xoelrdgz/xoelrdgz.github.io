---
layout: project
title: "Emotion Analyzer"
excerpt: "A Streamlit application for analyzing emotions and sentiment in text using pre-trained transformer models."
technologies: "Python, Streamlit, Hugging Face Transformers, Plotly"
status: "Completed"
tags: 
  - Natural Language Processing
  - Machine Learning
  - Text Analysis
  - Web Application
github_url: "https://github.com/xoelrdgz/emotion_analyzer"
date: "2025-05-01"
terminal_title: xoelrdgz@github:~/projects/emotion_analyzer
terminal_path: ~/projects/emotion_analyzer
terminal_command: cat project.md
---

## Overview

Emotion Analyzer is an interactive web application that helps users understand the emotional content of text. By leveraging state-of-the-art NLP models, it provides both emotion detection and sentiment analysis in an accessible interface.

## Features

- Dual analysis: Simultaneous emotion and sentiment detection
- Interactive UI: Clean, user-friendly interface built with Streamlit
- Customizable detection: Adjustable threshold for emotion sensitivity
- Analysis history: Track and compare recent text analyses
- Visual results: Interactive bar and radar charts via Plotly
- File support: Upload and analyze text files (.txt)

The goal of Emotion Analyzer is to make it easy to explore the emotional tone of text. By using Hugging Face transformer models, it can detect multiple emotions and give a quick sentiment overview in just a few clicks.

## Technical Details

The application is built around an `EmotionAnalyzer` class that loads two transformer models:

- A multi-label emotion classifier (detecting joy, sadness, anger, etc.)
- A sentiment analysis model (positive, negative, neutral)

Models are cached locally to improve performance after initial load. The architecture follows a clean separation between:

- Backend Model handling, text processing, and result normalization
- Frontend Streamlit interface with interactive controls and Plotly visualizations

## Challenges and Solutions

Working with large transformer models presented significant challenges, especially on limited hardware. To improve performance:

- Implemented local model caching to reduce loading times
- Added reasonable text length limits to prevent memory issues
- Optimized model inference for better response times

Making complex NLP results intuitive was another challenge. The solution involved:

- Normalizing outputs into clear emotion categories
- Designing adaptive visualizations that adjust to detected emotions
- Creating simple threshold controls for end-user customization

## Lessons Learned

This project provided valuable hands-on experience with:

- Implementing transformer models in practical applications
- Resource management for ML-powered web applications
- Error handling for better user experience
- Balancing technical capabilities with accessibility

Streamlit proved to be an excellent tool for rapid prototyping ML applications, while the visualization work highlighted how important good UI/UX is for making AI tools accessible to wider audiences.
