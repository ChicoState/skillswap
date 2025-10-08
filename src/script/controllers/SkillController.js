/* FILE HEADER
 * AUTHOR: Erik Flores-Siemsen | CREATED: 10/03/2025
 * UPDATED: 10/06/2025 | BY: Erik Flores-Siemsen| 
 * FILE DESCRIPTION: A controller class for browsing skills by category. 
 *                  Allows a user to filter and view available skills.
 */

export class SkillController 
{
    //skill controller constructor with a set of predefined categories and skills
    //ability to make new categorgies/sub categories given to users?
    constructor() 
    {
        this.categories = 
        {
            "Programming": [
                "C++", 
                "JavaScript", 
                "Python", 
                "HTML/CSS"
            ],
            "Design": [
                "UI/UX",
                "Figma",
                "Graphic Design",
                "3D Modeling"
            ],
            "Data": [
                "Database Design", 
                "SQL", 
                "Data Visualization", 
                "Machine Learning"
            ],
            "Other": [
                "Public Speaking",
                "Project Management",
                "Tutoring",
                "Writing"
            ]
        };
    }

    GetCategories() 
    {
        return Object.keys(this.categories);
    }

    GetSkillsByCategory(category) 
    {
        if (this.categories[category]) 
        {
            return this.categories[category];
        } 
        else 
        {
            console.warn("Category not found:", category);
            return [];
        }
    }

  
    SearchSkill(skillName) 
    {
        for (const [category, skills] of Object.entries(this.categories)) 
        {
            if (skills.includes(skillName)) 
            {
                return { category, skill: skillName };
            }
        }
        return null;
    }
}
