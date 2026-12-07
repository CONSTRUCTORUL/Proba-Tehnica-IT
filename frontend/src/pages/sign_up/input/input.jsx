import './input.css'

export default function InputField({ label, name, image, type = 'text', ...attributes }) {
  return (
    <label className="input-wrapper">
      {image && <img src={image} alt="" />}
      <span className="sr-only">{label}</span>
      <input type={type} name={name} placeholder={label} {...attributes} />
    </label>
  )
}
