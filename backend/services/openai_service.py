"""
OpenAI Service - handles all GPT interactions
"""

from openai import AsyncOpenAI
from typing import Optional, List, Dict, Any
import os
import base64
import json


class OpenAIService:
    """Service for interacting with OpenAI API"""

    def __init__(self):
        # Get API key from stored location
        from ..routers.api_key import get_stored_key
        api_key = get_stored_key() or os.getenv("OPENAI_API_KEY")

        if not api_key:
            raise ValueError("OpenAI API key not configured")

        self.client = AsyncOpenAI(api_key=api_key)

    async def generate_outline(
        self,
        topic: str,
        additional_instructions: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate a structured PPT outline from topic

        Returns:
            {
                "title": str,
                "subtitle": str,
                "sections": [
                    {
                        "title": str,
                        "points": [str],
                        "image_suggestion": str
                    }
                ]
            }
        """

        system_prompt = """You are an expert presentation designer. Generate a structured outline for a PowerPoint presentation.

Your response must be a valid JSON object with this exact structure:
{
    "title": "Main presentation title",
    "subtitle": "Optional subtitle",
    "sections": [
        {
            "title": "Section title",
            "points": ["Point 1", "Point 2", "Point 3"],
            "image_suggestion": "Description of an image that would fit this slide"
        }
    ]
}

Rules:
- Generate 5-8 sections (slides)
- Each section should have 3-5 bullet points
- Keep points concise (under 10 words each)
- Image suggestions should be descriptive but not too specific"""

        user_prompt = f"Create a presentation outline for: {topic}"
        if additional_instructions:
            user_prompt += f"\n\nAdditional instructions: {additional_instructions}"

        response = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.7
        )

        content = response.choices[0].message.content
        return json.loads(content)

    async def generate_ppt_image(
        self,
        outline: Dict[str, Any],
        style: str = "business"
    ) -> str:
        """
        Generate a PPT preview image using DALL-E 3

        Returns:
            Path to the saved image file
        """

        style_prompts = {
            "business": "professional corporate style, clean layout, blue and white color scheme",
            "creative": "modern creative design, bold colors, dynamic shapes",
            "minimal": "minimalist design, plenty of white space, simple typography",
            "colorful": "vibrant colors, playful design, engaging visuals"
        }

        # Create a prompt for the image
        prompt = f"""Create a professional PowerPoint slide design preview for a presentation titled "{outline.get('title', 'Presentation')}".

Style: {style_prompts.get(style, style_prompts['business'])}

The image should show:
- A clean, professional slide layout
- Title placeholder at the top
- Content area with bullet points placeholder
- Modern design elements

Make it look like a high-quality presentation template. Do not include any text - just the design layout."""

        response = await self.client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size="1792x1024",  # 16:9 aspect ratio for PPT
            quality="standard",
            n=1
        )

        image_url = response.data[0].url

        # Download and save the image
        import httpx
        async with httpx.AsyncClient() as client:
            img_response = await client.get(image_url)
            img_data = img_response.content

        # Save to local storage
        filename = f"outline_{hash(str(outline))[:8]}.png"
        filepath = os.path.join("data", "projects", filename)
        os.makedirs(os.path.dirname(filepath), exist_ok=True)

        with open(filepath, "wb") as f:
            f.write(img_data)

        return filepath

    async def analyze_image_for_pptx(self, image_path: str) -> Dict[str, Any]:
        """
        Analyze a PPT preview image and generate PPTX structure

        This uses GPT-4 Vision to understand the image layout and structure,
        then generates instructions for creating the actual PPTX
        """

        # Read and encode the image
        with open(image_path, "rb") as f:
            image_data = base64.b64encode(f.read()).decode("utf-8")

        system_prompt = """You are an expert PowerPoint designer. Analyze the provided image and generate a detailed PPTX structure.

Your response must be a valid JSON object with this structure:
{
    "slides": [
        {
            "layout": "title_slide" | "title_content" | "two_column" | "blank",
            "background": {
                "color": "#FFFFFF",
                "gradient": null
            },
            "elements": [
                {
                    "type": "text",
                    "position": {"x": 100, "y": 100, "width": 800, "height": 50},
                    "content": "Text content",
                    "style": {
                        "font_size": 24,
                        "font_name": "Arial",
                        "bold": false,
                        "color": "#333333"
                    }
                }
            ]
        }
    ],
    "theme": {
        "primary_color": "#0066CC",
        "secondary_color": "#666666",
        "font": "Arial"
    }
}

Analyze the design elements, colors, and layout from the image."""

        response = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": "Analyze this PPT design image and generate the PPTX structure:"
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/png;base64,{image_data}"
                            }
                        }
                    ]
                }
            ],
            response_format={"type": "json_object"},
            temperature=0.5
        )

        content = response.choices[0].message.content
        return json.loads(content)

    async def edit_pptx_content(
        self,
        current_content: Dict[str, Any],
        edit_instructions: str
    ) -> Dict[str, Any]:
        """
        Edit PPTX content based on user instructions

        Returns updated PPTX structure
        """

        system_prompt = """You are a PowerPoint editor. Modify the provided PPTX structure according to the user's instructions.

You must return the complete updated JSON structure."""

        response = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Current PPTX structure:\n{json.dumps(current_content, indent=2)}\n\nEdit instructions: {edit_instructions}"}
            ],
            response_format={"type": "json_object"},
            temperature=0.3
        )

        content = response.choices[0].message.content
        return json.loads(content)

    async def generate_slide_images(
        self,
        slide_descriptions: List[str]
    ) -> List[str]:
        """
        Generate images for multiple slides

        Returns list of image paths
        """

        image_paths = []

        for i, description in enumerate(slide_descriptions):
            response = await self.client.images.generate(
                model="dall-e-3",
                prompt=f"Create a professional slide image: {description}. Style: corporate, clean, professional.",
                size="1792x1024",
                quality="standard",
                n=1
            )

            image_url = response.data[0].url

            # Download and save
            import httpx
            async with httpx.AsyncClient() as client:
                img_response = await client.get(image_url)
                img_data = img_response.content

            filename = f"slide_image_{i}_{hash(description)[:8]}.png"
            filepath = os.path.join("data", "projects", filename)

            with open(filepath, "wb") as f:
                f.write(img_data)

            image_paths.append(filepath)

        return image_paths
