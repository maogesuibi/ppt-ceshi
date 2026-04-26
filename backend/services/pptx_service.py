"""
PPTX Service - handles PowerPoint file operations
"""

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from typing import Dict, Any, List, Optional
import os
import uuid


class PPTXService:
    """Service for creating and manipulating PPTX files"""

    def __init__(self):
        self.prs = None

    async def create_pptx(
        self,
        structure: Dict[str, Any],
        outline: Dict[str, Any]
    ) -> str:
        """
        Create a PPTX file from the generated structure and outline

        Returns:
            Path to the created PPTX file
        """

        self.prs = Presentation()
        self.prs.slide_width = Inches(13.333)  # 16:9
        self.prs.slide_height = Inches(7.5)

        # Get theme colors
        theme = structure.get("theme", {})
        primary_color = self._parse_color(theme.get("primary_color", "#0066CC"))
        secondary_color = self._parse_color(theme.get("secondary_color", "#666666"))

        # Add title slide
        self._add_title_slide(outline, primary_color, secondary_color)

        # Add content slides from outline
        sections = outline.get("sections", [])
        for section in sections:
            self._add_content_slide(section, primary_color, secondary_color)

        # Save the file
        filename = f"presentation_{uuid.uuid4().hex[:8]}.pptx"
        filepath = os.path.join("data", "projects", filename)
        os.makedirs(os.path.dirname(filepath), exist_ok=True)

        self.prs.save(filepath)

        return filepath

    def _add_title_slide(
        self,
        outline: Dict[str, Any],
        primary_color: RGBColor,
        secondary_color: RGBColor
    ):
        """Add a title slide"""

        slide_layout = self.prs.slide_layouts[6]  # Blank layout
        slide = self.prs.slides.add_slide(slide_layout)

        # Add title
        title_box = slide.shapes.add_textbox(
            Inches(0.5), Inches(2.5), Inches(12.333), Inches(1.5)
        )
        title_frame = title_box.text_frame
        title_frame.word_wrap = True

        p = title_frame.paragraphs[0]
        p.text = outline.get("title", "Untitled Presentation")
        p.font.size = Pt(44)
        p.font.bold = True
        p.font.color.rgb = primary_color
        p.alignment = PP_ALIGN.CENTER

        # Add subtitle if present
        subtitle = outline.get("subtitle")
        if subtitle:
            subtitle_box = slide.shapes.add_textbox(
                Inches(0.5), Inches(4.2), Inches(12.333), Inches(1)
            )
            subtitle_frame = subtitle_box.text_frame
            p = subtitle_frame.paragraphs[0]
            p.text = subtitle
            p.font.size = Pt(24)
            p.font.color.rgb = secondary_color
            p.alignment = PP_ALIGN.CENTER

    def _add_content_slide(
        self,
        section: Dict[str, Any],
        primary_color: RGBColor,
        secondary_color: RGBColor
    ):
        """Add a content slide with bullet points"""

        slide_layout = self.prs.slide_layouts[6]  # Blank layout
        slide = self.prs.slides.add_slide(slide_layout)

        # Add title
        title_box = slide.shapes.add_textbox(
            Inches(0.5), Inches(0.5), Inches(12.333), Inches(1)
        )
        title_frame = title_box.text_frame

        p = title_frame.paragraphs[0]
        p.text = section.get("title", "")
        p.font.size = Pt(32)
        p.font.bold = True
        p.font.color.rgb = primary_color

        # Add bullet points
        points = section.get("points", [])
        if points:
            content_box = slide.shapes.add_textbox(
                Inches(0.75), Inches(1.75), Inches(11.833), Inches(5)
            )
            text_frame = content_box.text_frame
            text_frame.word_wrap = True

            for i, point in enumerate(points):
                if i == 0:
                    p = text_frame.paragraphs[0]
                else:
                    p = text_frame.add_paragraph()

                p.text = f"• {point}"
                p.font.size = Pt(20)
                p.font.color.rgb = secondary_color
                p.space_after = Pt(12)

    def _parse_color(self, color_str: str) -> RGBColor:
        """Parse a hex color string to RGBColor"""

        color_str = color_str.lstrip('#')
        return RGBColor(
            int(color_str[0:2], 16),
            int(color_str[2:4], 16),
            int(color_str[4:6], 16)
        )

    async def add_images_to_slides(
        self,
        pptx_path: str,
        image_paths: List[str],
        slide_indices: List[int]
    ) -> str:
        """
        Add images to specific slides

        Returns:
            Path to the updated PPTX file
        """

        self.prs = Presentation(pptx_path)

        for idx, image_path in zip(slide_indices, image_paths):
            if idx < len(self.prs.slides):
                slide = self.prs.slides[idx]

                # Add image to the right side of the slide
                if os.path.exists(image_path):
                    slide.shapes.add_picture(
                        image_path,
                        Inches(7),  # Right side
                        Inches(1.5),
                        width=Inches(5.5)
                    )

        # Save to a new file
        filename = f"presentation_{uuid.uuid4().hex[:8]}_with_images.pptx"
        filepath = os.path.join("data", "projects", filename)
        self.prs.save(filepath)

        return filepath

    async def read_pptx_content(self, pptx_path: str) -> Dict[str, Any]:
        """
        Read and extract content from a PPTX file

        Returns structure with all slide content
        """

        self.prs = Presentation(pptx_path)

        slides_content = []

        for slide in self.prs.slides:
            slide_data = {
                "elements": []
            }

            for shape in slide.shapes:
                if shape.has_text_frame:
                    text = ""
                    for paragraph in shape.text_frame.paragraphs:
                        text += paragraph.text + "\n"

                    slide_data["elements"].append({
                        "type": "text",
                        "content": text.strip(),
                        "position": {
                            "x": shape.left,
                            "y": shape.top,
                            "width": shape.width,
                            "height": shape.height
                        }
                    })

                if hasattr(shape, "image"):
                    slide_data["elements"].append({
                        "type": "image",
                        "position": {
                            "x": shape.left,
                            "y": shape.top,
                            "width": shape.width,
                            "height": shape.height
                        }
                    })

            slides_content.append(slide_data)

        return {
            "slides": slides_content,
            "slide_count": len(slides_content)
        }
