class Skill {
  constructor(_name, _proficiency, _tags = []) {
    this.name = _name;
    this.proficiency = _proficiency;
    this.tags = _tags;
  }

  GetName() {
    return this.name;
  }

  GetProficiency() {
    return this.proficiency;
  }

  GetTags() {
    return this.tags;
  }

  SetName(newName) {
    this.name = newName;
  }

  SetProficiency(newProficiency) {
    this.proficiency = newProficiency;
  }

  SetTags(newTags) {
    this.tags = newTags;
  }
}

export default Skill;
