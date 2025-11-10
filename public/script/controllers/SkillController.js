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
        this.categories = {
            "Tech": [
                { name: "C++", difficulty: 4 },
                { name: "Python", difficulty: 3 },
                { name: "Web Development", difficulty: 3 }
            ],
            "Agriculture": [
                { name: "Gardening", difficulty: 2 },
                { name: "Farm Equipment Repair", difficulty: 4 }
            ],
            "Household Chores": [
                { name: "Cleaning", difficulty: 1 },
                { name: "Cooking", difficulty: 2 }
            ],
            "Small Tasks": [
                { name: "Dog Walking", difficulty: 1 },
                { name: "Errand Running", difficulty: 1 }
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
